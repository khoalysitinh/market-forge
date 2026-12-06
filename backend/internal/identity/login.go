package identity

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"github.com/nyaruka/phonenumbers"
	"golang.org/x/crypto/bcrypt"
)

func loginIdentifier(in LoginInput) (string, bool) {
	value := strings.TrimSpace(in.Identifier)
	if strings.Contains(value, "@") {
		return strings.ToLower(value), true
	}
	region := strings.ToUpper(strings.TrimSpace(in.CountryCode))
	if !strings.HasPrefix(value, "+") && region == "" {
		return "", false
	}
	phone, err := phonenumbers.Parse(value, region)
	if err != nil || !phonenumbers.IsValidNumber(phone) || phone.GetExtension() != "" {
		return "", false
	}
	return phonenumbers.Format(phone, phonenumbers.E164), false
}

// Login authenticates either a completed account or a password-protected,
// unfinished registration. No username lookup is performed.
func (s *Service) Login(ctx context.Context, in LoginInput) (LoginResult, error) {
	identifier, isEmail := loginIdentifier(in)
	if identifier == "" || len(identifier) > 254 || len(in.Password) > maxPasswordBytes || in.Password == "" {
		_ = bcrypt.CompareHashAndPassword(s.dummyHash, []byte("invalid"))
		return LoginResult{}, ErrInvalidCredentials
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return LoginResult{}, err
	}
	defer tx.Rollback()
	var id int64
	var hash, status string
	column := "verified_phone_e164"
	if isEmail {
		column = "email_canonical"
	}
	err = tx.QueryRowContext(ctx, `SELECT id,password_hash,status FROM users WHERE `+column+` = ? AND email_verified_at IS NOT NULL FOR UPDATE`, identifier).Scan(&id, &hash, &status)
	if err == nil {
		if bcrypt.CompareHashAndPassword([]byte(hash), []byte(in.Password)) != nil || status != "ACTIVE" {
			return LoginResult{}, ErrInvalidCredentials
		}
		token, err := randomToken(32)
		if err != nil {
			return LoginResult{}, err
		}
		csrf, err := randomToken(32)
		if err != nil {
			return LoginResult{}, err
		}
		now := s.now().UTC()
		sess := Session{UserID: id, CSRFToken: csrf, ExpiresAt: now.Add(s.sessionTTL)}
		if err = insertSession(ctx, tx, hashToken(token), sess, now); err != nil {
			return LoginResult{}, err
		}
		if _, err = tx.ExecContext(ctx, `UPDATE users SET last_login_at = ? WHERE id = ?`, now, id); err != nil {
			return LoginResult{}, err
		}
		user, err := getUserByID(ctx, tx, id)
		if err != nil {
			return LoginResult{}, err
		}
		if err = tx.Commit(); err != nil {
			return LoginResult{}, err
		}
		return LoginResult{User: user, Token: token, CSRFToken: csrf, ExpiresAt: sess.ExpiresAt}, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return LoginResult{}, err
	}
	if isEmail {
		err = tx.QueryRowContext(ctx, `SELECT id,password_hash FROM signup_registrations WHERE email_canonical = ? AND step = 'PENDING_PROFILE' AND email_verified_at IS NOT NULL AND completed_user_id IS NULL FOR UPDATE`, identifier).Scan(&id, &hash)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return LoginResult{}, err
		}
		if err == nil {
			if bcrypt.CompareHashAndPassword([]byte(hash), []byte(in.Password)) != nil {
				return LoginResult{}, ErrInvalidCredentials
			}
			token, err := randomToken(32)
			if err != nil {
				return LoginResult{}, err
			}
			now := s.now().UTC()
			expires := now.Add(signupSessionTTL)
			if _, err = tx.ExecContext(ctx, `INSERT INTO signup_sessions (token_hash,registration_id,created_at,expires_at,proof) VALUES (?,?,?,?,'PASSWORD')`, hashToken(token), id, now, expires); err != nil {
				return LoginResult{}, err
			}
			if err = tx.Commit(); err != nil {
				return LoginResult{}, err
			}
			return LoginResult{Token: token, ExpiresAt: expires, NextStep: "PENDING_PROFILE"}, nil
		}
	}
	_ = bcrypt.CompareHashAndPassword(s.dummyHash, []byte(in.Password))
	return LoginResult{}, ErrInvalidCredentials
}

// Lock registrations before sessions consistently with signup/start and login.
func lockSignupSession(ctx context.Context, tx *sql.Tx, token string, now time.Time) (int64, string, error) {
	var id int64
	var proof string
	err := tx.QueryRowContext(ctx, `SELECT registration_id FROM signup_sessions WHERE token_hash = ?`, hashToken(token)).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, "", errSignupSession
	}
	if err != nil {
		return 0, "", err
	}
	var completed sql.NullInt64
	err = tx.QueryRowContext(ctx, `SELECT completed_user_id FROM signup_registrations WHERE id = ? FOR UPDATE`, id).Scan(&completed)
	if err != nil {
		return 0, "", err
	}
	if completed.Valid {
		return 0, "", errSignupSession
	}
	err = tx.QueryRowContext(ctx, `SELECT proof FROM signup_sessions WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ? FOR UPDATE`, hashToken(token), now).Scan(&proof)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, "", errSignupSession
	}
	return id, proof, err
}

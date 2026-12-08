package identity

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/database"
)

// errNoRows is returned by repository lookups when nothing matches.
var errNoRows = errors.New("identity: not found")

func insertUser(ctx context.Context, q database.Querier, in RegisterInput, hash string, now time.Time) (int64, error) {
	publicID := make([]byte, 16)
	if _, err := rand.Read(publicID); err != nil {
		return 0, fmt.Errorf("generate public user id: %w", err)
	}
	// Mark the random value as an RFC 4122 version 4 UUID.
	publicID[6] = (publicID[6] & 0x0f) | 0x40
	publicID[8] = (publicID[8] & 0x3f) | 0x80

	res, err := q.ExecContext(ctx,
		"INSERT INTO users (public_id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
		publicID, in.Username, in.DisplayName, hash, now)
	if err != nil {
		return 0, err // caller checks database.IsDuplicateKey
	}
	return res.LastInsertId()
}

func getUserByID(ctx context.Context, q database.Querier, id int64) (User, error) {
	var u User
	err := q.QueryRowContext(ctx,
		"SELECT id, public_id, username, display_name, created_at FROM users WHERE id = ?", id).
		Scan(&u.ID, newPublicIDScanner(&u.PublicID), &u.Username, &u.DisplayName, &u.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return User{}, errNoRows
	}
	if err != nil {
		return User{}, fmt.Errorf("get user: %w", err)
	}
	return u, nil
}

// getCredentials returns the user and password hash for a username.
func getCredentials(ctx context.Context, q database.Querier, username string) (User, string, error) {
	var u User
	var hash string
	err := q.QueryRowContext(ctx,
		"SELECT id, public_id, username, display_name, created_at, password_hash FROM users WHERE username = ?", username).
		Scan(&u.ID, newPublicIDScanner(&u.PublicID), &u.Username, &u.DisplayName, &u.CreatedAt, &hash)
	if errors.Is(err, sql.ErrNoRows) {
		return User{}, "", errNoRows
	}
	if err != nil {
		return User{}, "", fmt.Errorf("get credentials: %w", err)
	}
	return u, hash, nil
}

type publicIDScanner struct{ target *string }

func newPublicIDScanner(target *string) *publicIDScanner {
	return &publicIDScanner{target: target}
}

func (s *publicIDScanner) Scan(src any) error {
	value, ok := src.([]byte)
	if !ok || len(value) != 16 {
		return fmt.Errorf("invalid binary public user id")
	}
	*s.target = fmt.Sprintf("%x-%x-%x-%x-%x", value[:4], value[4:6], value[6:8], value[8:10], value[10:16])
	return nil
}

func insertSession(ctx context.Context, q database.Querier, tokenHash string, s Session, now time.Time) error {
	_, err := q.ExecContext(ctx, `INSERT INTO sessions (token_hash, user_id, csrf_token, created_at, expires_at)
		VALUES (?, ?, ?, ?, ?)`, tokenHash, s.UserID, s.CSRFToken, now, s.ExpiresAt)
	if err != nil {
		return fmt.Errorf("insert session: %w", err)
	}
	return nil
}

// getActiveSession returns a session that is neither expired nor revoked.
func getActiveSession(ctx context.Context, q database.Querier, tokenHash string, now time.Time) (Session, error) {
	var s Session
	err := q.QueryRowContext(ctx, `SELECT s.user_id, s.csrf_token, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.status = 'ACTIVE'`, tokenHash, now).
		Scan(&s.UserID, &s.CSRFToken, &s.ExpiresAt)
	if errors.Is(err, sql.ErrNoRows) {
		return Session{}, errNoRows
	}
	if err != nil {
		return Session{}, fmt.Errorf("get session: %w", err)
	}
	return s, nil
}

func revokeSession(ctx context.Context, q database.Querier, tokenHash string, now time.Time) error {
	_, err := q.ExecContext(ctx,
		"UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL", now, tokenHash)
	if err != nil {
		return fmt.Errorf("revoke session: %w", err)
	}
	return nil
}

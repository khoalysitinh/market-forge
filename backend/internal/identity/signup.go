package identity

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"net/mail"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
	"golang.org/x/crypto/bcrypt"
)

const (
	SignupCookieName = "mf_signup"
	signupSessionTTL = 24 * time.Hour
	verificationTTL  = 10 * time.Minute
	resendCooldown   = 60 * time.Second
)

var (
	errInvalidSignupEmail = apperr.New(apperr.KindInvalid, "INVALID_GMAIL", "Enter a valid Gmail address")
	errSignupAdvanced     = apperr.New(apperr.KindConflict, "SIGNUP_ALREADY_ADVANCED", "Continue this registration by signing in")
	errSignupSession      = apperr.New(apperr.KindUnauthorized, "SIGNUP_SESSION_INVALID", "Restart email verification")
	errSignupCodeInvalid  = apperr.New(apperr.KindInvalid, "INVALID_PASSCODE", "The verification code is invalid")
	errSignupCodeExpired  = apperr.New(apperr.KindConflict, "PASSCODE_EXPIRED", "Request a new verification code")
	errSignupCodeLocked   = apperr.New(apperr.KindConflict, "PASSCODE_ATTEMPTS_EXCEEDED", "Request a new verification code")
	errSignupStep         = apperr.New(apperr.KindConflict, "SIGNUP_STEP_CONFLICT", "This registration is not ready for a password")
)

type signupStartInput struct {
	Email string `json:"email"`
}

type signupStartResponse struct {
	NextStep string `json:"next_step"`
}

type signupVerifyInput struct {
	Code string `json:"code"`
}

type signupPasswordInput struct {
	Password string `json:"password"`
}

// SignupStart creates or resumes an email-stage registration, stores only an
// HMAC of the passcode, and sends the code after the database transaction commits.
func (h *Handler) SignupStart(w http.ResponseWriter, r *http.Request) {
	var in signupStartInput
	if err := httpserver.DecodeJSON(w, r, &in); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if !h.allowAuthAttempt(w, r, "signup-start", 5, in.Email, 2) {
		return
	}
	email, canonical, err := normalizeSignupGmail(in.Email)
	if err != nil {
		httpserver.WriteError(w, r, errInvalidSignupEmail)
		return
	}
	if len(h.signupCodeHMACSecret) < 32 {
		httpserver.WriteError(w, r, errors.New("MF_SIGNUP_CODE_HMAC_SECRET must contain at least 32 bytes"))
		return
	}
	if h.mailer == nil {
		httpserver.WriteError(w, r, errors.New("signup email service is not configured"))
		return
	}

	now := h.svc.now().UTC()
	tx, err := h.svc.db.BeginTx(r.Context(), nil)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("begin signup transaction: %w", err))
		return
	}
	defer tx.Rollback()

	_, err = tx.ExecContext(r.Context(), `INSERT INTO signup_registrations
		(email, email_canonical, step, created_at, updated_at)
		VALUES (?, ?, 'PENDING_EMAIL', ?, ?)
		ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), email = VALUES(email), updated_at = VALUES(updated_at)`,
		email, canonical, now, now)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("upsert signup registration: %w", err))
		return
	}

	var registrationID int64
	var step string
	var completedUserID sql.NullInt64
	if err := tx.QueryRowContext(r.Context(), `SELECT id, step, completed_user_id
		FROM signup_registrations WHERE email_canonical = ? FOR UPDATE`, canonical).
		Scan(&registrationID, &step, &completedUserID); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("load signup registration: %w", err))
		return
	}
	if completedUserID.Valid || step == "PENDING_PROFILE" {
		// Keep the response and cookie behavior indistinguishable from a new
		// signup. This session is status-only: lockSignupSession rejects completed
		// registrations, and a NONE proof cannot advance a pending profile.
		sessionToken, tokenErr := randomToken(32)
		if tokenErr != nil {
			httpserver.WriteError(w, r, tokenErr)
			return
		}
		if _, err := tx.ExecContext(r.Context(), `INSERT INTO signup_sessions
			(token_hash, registration_id, created_at, expires_at) VALUES (?, ?, ?, ?)`,
			hashToken(sessionToken), registrationID, now, now.Add(signupSessionTTL)); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("save signup session: %w", err))
			return
		}
		if err := tx.Commit(); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("commit signup start: %w", err))
			return
		}
		setSignupCookie(w, sessionToken, now.Add(signupSessionTTL), h.cookieSecure)
		httpserver.WriteJSON(w, http.StatusAccepted, signupStartResponse{NextStep: "VERIFY_EMAIL"})
		return
	}

	var lastSent sql.NullTime
	if err := tx.QueryRowContext(r.Context(), `SELECT MAX(sent_at) FROM email_verifications
		WHERE registration_id = ?`, registrationID).Scan(&lastSent); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("check signup resend cooldown: %w", err))
		return
	}
	if lastSent.Valid && now.Sub(lastSent.Time) < resendCooldown {
		sessionToken, tokenErr := randomToken(32)
		if tokenErr != nil {
			httpserver.WriteError(w, r, tokenErr)
			return
		}
		if _, err := tx.ExecContext(r.Context(), `INSERT INTO signup_sessions
			(token_hash, registration_id, created_at, expires_at) VALUES (?, ?, ?, ?)`,
			hashToken(sessionToken), registrationID, now, now.Add(signupSessionTTL)); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("save signup session: %w", err))
			return
		}
		if err := tx.Commit(); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("commit signup start: %w", err))
			return
		}
		setSignupCookie(w, sessionToken, now.Add(signupSessionTTL), h.cookieSecure)
		httpserver.WriteJSON(w, http.StatusAccepted, signupStartResponse{NextStep: "VERIFY_EMAIL"})
		return
	}

	code, err := generateSignupCode()
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("generate signup verification code: %w", err))
		return
	}
	sessionToken, err := randomToken(32)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("generate signup session token: %w", err))
		return
	}
	sessionTokenHash := hashToken(sessionToken)
	codeHash := hashSignupCode(h.signupCodeHMACSecret, registrationID, code)

	if _, err := tx.ExecContext(r.Context(), `UPDATE email_verifications
		SET invalidated_at = ? WHERE registration_id = ? AND used_at IS NULL AND invalidated_at IS NULL`,
		now, registrationID); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("invalidate previous signup codes: %w", err))
		return
	}
	verificationResult, err := tx.ExecContext(r.Context(), `INSERT INTO email_verifications
		(registration_id, code_hash, attempts, sent_at, expires_at, created_at)
		VALUES (?, ?, 0, ?, ?, ?)`, registrationID, codeHash, now, now.Add(verificationTTL), now)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("save signup verification code: %w", err))
		return
	}
	verificationID, err := verificationResult.LastInsertId()
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("read signup verification id: %w", err))
		return
	}
	if _, err := tx.ExecContext(r.Context(), `INSERT INTO signup_sessions
		(token_hash, registration_id, created_at, expires_at) VALUES (?, ?, ?, ?)`,
		sessionTokenHash, registrationID, now, now.Add(signupSessionTTL)); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("save signup session: %w", err))
		return
	}
	if err := tx.Commit(); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("commit signup start: %w", err))
		return
	}

	if err := h.mailer.SendVerificationCode(email, code); err != nil {
		cleanupCtx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), 2*time.Second)
		defer cancel()
		_, cleanupErr := h.svc.db.ExecContext(cleanupCtx, `UPDATE email_verifications
			SET invalidated_at = ? WHERE id = ? AND invalidated_at IS NULL`, now, verificationID)
		if cleanupErr == nil {
			_, cleanupErr = h.svc.db.ExecContext(cleanupCtx, `UPDATE signup_sessions
				SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL`, now, sessionTokenHash)
		}
		if cleanupErr != nil {
			err = fmt.Errorf("send signup verification email: %v; invalidate failed delivery: %w", err, cleanupErr)
		} else {
			err = fmt.Errorf("send signup verification email: %w", err)
		}
		httpserver.WriteError(w, r, err)
		return
	}

	setSignupCookie(w, sessionToken, now.Add(signupSessionTTL), h.cookieSecure)
	httpserver.WriteJSON(w, http.StatusAccepted, signupStartResponse{NextStep: "VERIFY_EMAIL"})
}

// SignupVerifyEmail consumes the latest valid passcode for the signup cookie's
// registration and advances it to the password stage.
func (h *Handler) SignupVerifyEmail(w http.ResponseWriter, r *http.Request) {
	var in signupVerifyInput
	if err := httpserver.DecodeJSON(w, r, &in); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if !h.allowAuthAttempt(w, r, "signup-verify", 20, "", 0) {
		return
	}
	if len(in.Code) != 6 {
		httpserver.WriteError(w, r, errSignupCodeInvalid)
		return
	}
	for _, digit := range in.Code {
		if digit < '0' || digit > '9' {
			httpserver.WriteError(w, r, errSignupCodeInvalid)
			return
		}
	}
	if len(h.signupCodeHMACSecret) < 32 {
		httpserver.WriteError(w, r, errors.New("MF_SIGNUP_CODE_HMAC_SECRET must contain at least 32 bytes"))
		return
	}
	cookie, err := r.Cookie(SignupCookieName)
	if err != nil || cookie.Value == "" {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}

	now := h.svc.now().UTC()
	tx, err := h.svc.db.BeginTx(r.Context(), nil)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("begin signup verification: %w", err))
		return
	}
	defer tx.Rollback()

	registrationID, proof, err := lockSignupSession(r.Context(), tx, cookie.Value, now)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	var step string
	if err := tx.QueryRowContext(r.Context(), `SELECT step FROM signup_registrations WHERE id = ? FOR UPDATE`,
		registrationID).Scan(&step); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("load signup registration: %w", err))
		return
	}
	if (step == "PENDING_PASSWORD" && proof == "EMAIL") || (step == "PENDING_PROFILE" && proof == "PASSWORD") {
		if err := tx.Commit(); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("commit resumed signup verification: %w", err))
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, signupStartResponse{NextStep: step})
		return
	}
	if step != "PENDING_EMAIL" && step != "PENDING_PASSWORD" {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}

	var verificationID int64
	var codeHash string
	var attempts uint8
	var expiresAt time.Time
	if err := tx.QueryRowContext(r.Context(), `SELECT id, code_hash, attempts, expires_at FROM email_verifications
		WHERE registration_id = ? AND used_at IS NULL AND invalidated_at IS NULL
		ORDER BY id DESC LIMIT 1 FOR UPDATE`, registrationID).
		Scan(&verificationID, &codeHash, &attempts, &expiresAt); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			httpserver.WriteError(w, r, errSignupCodeInvalid)
			return
		}
		httpserver.WriteError(w, r, fmt.Errorf("load signup verification: %w", err))
		return
	}
	if attempts >= 5 {
		httpserver.WriteError(w, r, errSignupCodeLocked)
		return
	}
	if !now.Before(expiresAt) {
		if _, err := tx.ExecContext(r.Context(), `UPDATE email_verifications SET invalidated_at = ? WHERE id = ?`, now, verificationID); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("expire signup verification: %w", err))
			return
		}
		if err := tx.Commit(); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("commit expired signup verification: %w", err))
			return
		}
		httpserver.WriteError(w, r, errSignupCodeExpired)
		return
	}
	wantHash := hashSignupCode(h.signupCodeHMACSecret, registrationID, in.Code)
	if subtle.ConstantTimeCompare([]byte(codeHash), []byte(wantHash)) != 1 {
		_, err := tx.ExecContext(r.Context(), `UPDATE email_verifications
			SET attempts = ?,
				invalidated_at = CASE WHEN ? >= 5 THEN ? ELSE invalidated_at END
			WHERE id = ?`, attempts+1, attempts+1, now, verificationID)
		if err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("record signup passcode attempt: %w", err))
			return
		}
		if err := tx.Commit(); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("commit signup passcode attempt: %w", err))
			return
		}
		if attempts >= 4 {
			httpserver.WriteError(w, r, errSignupCodeLocked)
			return
		}
		httpserver.WriteError(w, r, errSignupCodeInvalid)
		return
	}
	if _, err := tx.ExecContext(r.Context(), `UPDATE email_verifications SET used_at = ? WHERE id = ?`, now, verificationID); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("consume signup passcode: %w", err))
		return
	}
	if _, err := tx.ExecContext(r.Context(), `UPDATE signup_registrations SET step = 'PENDING_PASSWORD', email_verified_at = ?, updated_at = ? WHERE id = ?`,
		now, now, registrationID); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("advance signup after email verification: %w", err))
		return
	}
	if _, err := tx.ExecContext(r.Context(), `UPDATE signup_sessions SET proof = 'EMAIL' WHERE token_hash = ?`, hashToken(cookie.Value)); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if err := tx.Commit(); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("commit signup email verification: %w", err))
		return
	}
	httpserver.WriteJSON(w, http.StatusOK, signupStartResponse{NextStep: "PENDING_PASSWORD"})
}

// SignupSetPassword stores a bcrypt hash for the verified registration and
// advances it to the profile stage.
func (h *Handler) SignupSetPassword(w http.ResponseWriter, r *http.Request) {
	var in signupPasswordInput
	if err := httpserver.DecodeJSON(w, r, &in); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if !h.allowAuthAttempt(w, r, "signup-password", 10, "", 0) {
		return
	}
	if utf8.RuneCountInString(in.Password) < minPasswordLen || len(in.Password) > maxPasswordBytes {
		httpserver.WriteError(w, r, ErrInvalidPassword)
		return
	}
	cookie, err := r.Cookie(SignupCookieName)
	if err != nil || cookie.Value == "" {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}

	now := h.svc.now().UTC()
	tx, err := h.svc.db.BeginTx(r.Context(), nil)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("begin signup password update: %w", err))
		return
	}
	defer tx.Rollback()

	registrationID, proof, err := lockSignupSession(r.Context(), tx, cookie.Value, now)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if proof != "EMAIL" && proof != "PASSWORD" {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}
	var step string
	var emailVerifiedAt sql.NullTime
	if err := tx.QueryRowContext(r.Context(), `SELECT step, email_verified_at FROM signup_registrations
		WHERE id = ? FOR UPDATE`, registrationID).Scan(&step, &emailVerifiedAt); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("load signup step for password update: %w", err))
		return
	}
	if step == "PENDING_PROFILE" && proof == "PASSWORD" {
		if err := tx.Commit(); err != nil {
			httpserver.WriteError(w, r, fmt.Errorf("commit resumed signup password step: %w", err))
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, signupStartResponse{NextStep: step})
		return
	}
	if step != "PENDING_PASSWORD" || !emailVerifiedAt.Valid || proof != "EMAIL" {
		httpserver.WriteError(w, r, errSignupStep)
		return
	}
	passwordHash, err := bcrypt.GenerateFromPassword([]byte(in.Password), h.svc.bcryptCost)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("hash signup password: %w", err))
		return
	}
	if _, err := tx.ExecContext(r.Context(), `UPDATE signup_registrations
		SET password_hash = ?, step = 'PENDING_PROFILE', updated_at = ?
		WHERE id = ? AND step = 'PENDING_PASSWORD'`, passwordHash, now, registrationID); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("save signup password: %w", err))
		return
	}
	if _, err := tx.ExecContext(r.Context(), `UPDATE signup_sessions SET proof = 'PASSWORD' WHERE token_hash = ?`, hashToken(cookie.Value)); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if err := tx.Commit(); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("commit signup password: %w", err))
		return
	}
	httpserver.WriteJSON(w, http.StatusOK, signupStartResponse{NextStep: "PENDING_PROFILE"})
}

func setSignupCookie(w http.ResponseWriter, token string, expires time.Time, secure bool) {
	http.SetCookie(w, &http.Cookie{
		Name: SignupCookieName, Value: token, Path: "/api/", Expires: expires,
		MaxAge: int(signupSessionTTL.Seconds()), HttpOnly: true, Secure: secure,
		SameSite: http.SameSiteLaxMode,
	})
}

func normalizeSignupGmail(input string) (string, string, error) {
	email := strings.TrimSpace(input)
	if len(email) == 0 || len(email) > 254 || strings.ContainsAny(email, "\r\n") {
		return "", "", errInvalidSignupEmail
	}
	parsed, err := mail.ParseAddress(email)
	if err != nil || parsed.Address != email {
		return "", "", errInvalidSignupEmail
	}
	at := strings.LastIndexByte(email, '@')
	if at < 1 || !strings.EqualFold(email[at+1:], "gmail.com") {
		return "", "", errInvalidSignupEmail
	}
	return email, strings.ToLower(email[:at]) + "@gmail.com", nil
}

func generateSignupCode() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1_000_000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

func hashSignupCode(secret string, registrationID int64, code string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = fmt.Fprintf(mac, "%d:%s", registrationID, code)
	return hex.EncodeToString(mac.Sum(nil))
}

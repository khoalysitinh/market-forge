package identity

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/database"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
	"github.com/nyaruka/phonenumbers"
	"golang.org/x/text/unicode/norm"
)

// Versions are controlled by the server; clients must display these documents
// and submit the same versions when recording consent.
const signupTermsVersion = "2026-12-04"
const signupPrivacyVersion = "2026-12-04"

type signupCompleteInput struct {
	CountryCode    string `json:"country_code"`
	DisplayName    string `json:"display_name"`
	Phone          string `json:"phone"`
	Birthday       string `json:"birthday"`
	AcceptTerms    bool   `json:"accept_terms"`
	TermsVersion   string `json:"terms_version"`
	PrivacyVersion string `json:"privacy_version"`
}

func (h *Handler) SignupComplete(w http.ResponseWriter, r *http.Request) {
	if !h.allowAuthAttempt(w, r, "signup-complete", 10, "", 0) {
		return
	}
	var in signupCompleteInput
	if err := httpserver.DecodeJSON(w, r, &in); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	in.DisplayName = strings.TrimSpace(in.DisplayName)
	in.CountryCode = strings.ToUpper(strings.TrimSpace(in.CountryCode))
	in.Birthday = strings.TrimSpace(in.Birthday)
	if n := utf8.RuneCountInString(in.DisplayName); n < 1 || n > maxDisplayNameLen {
		httpserver.WriteError(w, r, ErrInvalidDisplayName)
		return
	}
	if len(in.CountryCode) != 2 || phonenumbers.GetCountryCodeForRegion(in.CountryCode) == 0 {
		httpserver.WriteError(w, r, apperr.New(apperr.KindInvalid, "INVALID_COUNTRY", "Select a supported country"))
		return
	}
	phone, err := phonenumbers.Parse(strings.TrimSpace(in.Phone), in.CountryCode)
	if err != nil || !phonenumbers.IsValidNumberForRegion(phone, in.CountryCode) || phone.GetExtension() != "" {
		httpserver.WriteError(w, r, apperr.New(apperr.KindInvalid, "INVALID_PHONE", "Enter a valid phone number for the selected country"))
		return
	}
	var birthday any
	if in.Birthday != "" {
		parsedBirthday, parseErr := time.Parse("2006-01-02", in.Birthday)
		if parseErr != nil || parsedBirthday.Format("2006-01-02") != in.Birthday || parsedBirthday.After(h.svc.now().UTC().Truncate(24*time.Hour)) {
			httpserver.WriteError(w, r, apperr.New(apperr.KindInvalid, "INVALID_BIRTHDAY", "Enter a valid birthday that is not in the future"))
			return
		}
		birthday = in.Birthday
	}
	if !in.AcceptTerms || in.TermsVersion != signupTermsVersion || in.PrivacyVersion != signupPrivacyVersion {
		httpserver.WriteError(w, r, apperr.New(apperr.KindInvalid, "TERMS_ACCEPTANCE_REQUIRED", "Accept the current terms and privacy policy"))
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
		httpserver.WriteError(w, r, fmt.Errorf("begin signup completion: %w", err))
		return
	}
	defer tx.Rollback()
	registrationID, proof, err := lockSignupSession(r.Context(), tx, cookie.Value, now)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if proof != "PASSWORD" {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}
	var step, email, canonical string
	var password sql.NullString
	var verified sql.NullTime
	var completed sql.NullInt64
	err = tx.QueryRowContext(r.Context(), `SELECT step,email,email_canonical,password_hash,email_verified_at,completed_user_id FROM signup_registrations WHERE id = ? FOR UPDATE`, registrationID).Scan(&step, &email, &canonical, &password, &verified, &completed)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("load signup completion: %w", err))
		return
	}
	if step != "PENDING_PROFILE" || !password.Valid || !verified.Valid || completed.Valid {
		httpserver.WriteError(w, r, errSignupStep)
		return
	}
	// Prefer the local part of the verified email as the username. If it is
	// already taken, add a deterministic numeric suffix; the unique index is
	// still the final authority when signups happen concurrently.
	var userID int64
	usernameBase := signupUsernameBase(canonical)
	for attempt := 0; attempt < 1000; attempt++ {
		username := signupUsernameCandidate(usernameBase, attempt)
		userID, err = insertUser(r.Context(), tx, RegisterInput{Username: username, DisplayName: in.DisplayName}, password.String, now)
		if !database.IsDuplicateKey(err) {
			break
		}
	}
	if err != nil {
		if database.IsDuplicateKey(err) {
			httpserver.WriteError(w, r, ErrUsernameTaken)
			return
		}
		httpserver.WriteError(w, r, fmt.Errorf("create signup user: %w", err))
		return
	}
	_, err = tx.ExecContext(r.Context(), `UPDATE users SET email=?,email_canonical=?,email_verified_at=?,country_code=?,phone_e164=?,birthday=?,terms_version=?,privacy_version=?,accepted_at=?,last_login_at=? WHERE id=?`, email, canonical, verified.Time, in.CountryCode, phonenumbers.Format(phone, phonenumbers.E164), birthday, signupTermsVersion, signupPrivacyVersion, now, now, userID)
	if database.IsDuplicateKey(err) {
		httpserver.WriteError(w, r, apperr.New(apperr.KindConflict, "EMAIL_ALREADY_REGISTERED", "This email is already registered"))
		return
	}
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("save signup profile: %w", err))
		return
	}
	token, err := randomToken(32)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	csrf, err := randomToken(32)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	session := Session{UserID: userID, CSRFToken: csrf, ExpiresAt: now.Add(h.svc.sessionTTL)}
	if err = insertSession(r.Context(), tx, hashToken(token), session, now); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	_, err = tx.ExecContext(r.Context(), `UPDATE signup_registrations SET completed_user_id=?,password_hash=NULL,updated_at=? WHERE id=?`, userID, now, registrationID)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	_, err = tx.ExecContext(r.Context(), `UPDATE signup_sessions SET revoked_at=? WHERE registration_id=? AND revoked_at IS NULL`, now, registrationID)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	user, err := getUserByID(r.Context(), tx, userID)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if err = tx.Commit(); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("commit signup completion: %w", err))
		return
	}
	http.SetCookie(w, &http.Cookie{Name: CookieName, Value: token, Path: "/api/", HttpOnly: true, Secure: h.cookieSecure, SameSite: http.SameSiteLaxMode, Expires: session.ExpiresAt, MaxAge: int(h.svc.sessionTTL.Seconds())})
	http.SetCookie(w, &http.Cookie{Name: SignupCookieName, Path: "/api/", HttpOnly: true, Secure: h.cookieSecure, SameSite: http.SameSiteLaxMode, MaxAge: -1})
	httpserver.WriteJSON(w, http.StatusCreated, meResponse{User: user, CSRFToken: csrf, ExpiresAt: session.ExpiresAt})
}

func signupUsernameBase(email string) string {
	localPart := email
	if at := strings.LastIndexByte(email, '@'); at > 0 {
		localPart = email[:at]
	}
	var b strings.Builder
	for _, c := range strings.ToLower(norm.NFD.String(localPart)) {
		if c == 'đ' {
			c = 'd'
		}
		if c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || c == '_' {
			b.WriteRune(c)
		} else if unicode.Is(unicode.Mn, c) {
			continue
		} else if b.Len() > 0 && b.String()[b.Len()-1] != '_' {
			b.WriteByte('_')
		}
		if b.Len() >= 32 {
			break
		}
	}
	base := strings.Trim(b.String(), "_")
	if len(base) < 3 {
		return "user"
	}
	return base
}

func signupUsernameCandidate(base string, attempt int) string {
	if attempt == 0 {
		return base
	}
	suffix := fmt.Sprintf("_%d", attempt+1)
	maxBaseLength := 32 - len(suffix)
	if len(base) > maxBaseLength {
		base = base[:maxBaseLength]
	}
	return strings.TrimRight(base, "_") + suffix
}

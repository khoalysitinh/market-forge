package identity

import (
	"database/sql"
	"net/http"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
)

// SignupStatus never grants rights from the registration's step alone.
func (h *Handler) SignupStatus(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if !h.allowAuthAttempt(w, r, "signup-status", 60, "", 0) {
		return
	}
	cookie, err := r.Cookie(SignupCookieName)
	if err != nil {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}
	var step, proof, email string
	var completed sql.NullInt64
	err = h.svc.db.QueryRowContext(r.Context(), `SELECT sr.step, ss.proof, sr.email, sr.completed_user_id
		FROM signup_sessions ss
		JOIN signup_registrations sr ON sr.id = ss.registration_id
		WHERE ss.token_hash = ? AND ss.revoked_at IS NULL AND ss.expires_at > ?`,
		hashToken(cookie.Value), h.svc.now().UTC()).Scan(&step, &proof, &email, &completed)
	if err != nil {
		httpserver.WriteError(w, r, errSignupSession)
		return
	}
	// A decoy status-only session for an existing account has the same visible
	// next step as a new signup. It cannot pass lockSignupSession in mutating
	// signup endpoints.
	next := "VERIFY_EMAIL"
	if !completed.Valid {
		next, err = signupNextStep(step, proof)
		if err != nil {
			httpserver.WriteError(w, r, err)
			return
		}
	}
	httpserver.WriteJSON(w, http.StatusOK, map[string]string{"next_step": next, "email": email})
}

func signupNextStep(step, proof string) (string, error) {
	switch step {
	case "PENDING_EMAIL":
		return "VERIFY_EMAIL", nil
	case "PENDING_PASSWORD":
		if proof == "EMAIL" {
			return step, nil
		}
		return "VERIFY_EMAIL", nil
	case "PENDING_PROFILE":
		if proof == "PASSWORD" {
			return step, nil
		}
		if proof == "NONE" {
			return "VERIFY_EMAIL", nil
		}
	}
	return "", errSignupSession
}

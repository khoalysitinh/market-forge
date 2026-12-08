package identity

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
)

type accountProfile struct {
	PublicID      string  `json:"public_id"`
	Email         *string `json:"email"`
	EmailVerified bool    `json:"email_verified"`
	PhoneE164     *string `json:"phone_e164"`
	PhoneVerified bool    `json:"phone_verified"`
	CountryCode   *string `json:"country_code"`
	Birthday      *string `json:"birthday"`
	Bio           *string `json:"bio"`
}

// Profile handles GET /api/v1/me/profile. The owner is resolved from the session.
func (h *Handler) Profile(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	profile, err := h.svc.accountProfile(r.Context(), mustAuth(r.Context()).user)
	if err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	httpserver.WriteJSON(w, http.StatusOK, profile)
}

func (s *Service) accountProfile(ctx context.Context, user User) (accountProfile, error) {
	profile := accountProfile{PublicID: user.PublicID}
	err := s.db.QueryRowContext(ctx, `SELECT email, email IS NOT NULL AND email_verified_at IS NOT NULL,
		phone_e164, phone_e164 IS NOT NULL AND phone_verified_at IS NOT NULL, country_code,
		DATE_FORMAT(birthday, '%Y-%m-%d'), bio
		FROM users WHERE id = ? AND status = 'ACTIVE'`, user.ID).
		Scan(&profile.Email, &profile.EmailVerified, &profile.PhoneE164, &profile.PhoneVerified, &profile.CountryCode, &profile.Birthday, &profile.Bio)
	if errors.Is(err, sql.ErrNoRows) {
		return accountProfile{}, apperr.ErrUnauthenticated
	}
	if err != nil {
		return accountProfile{}, fmt.Errorf("read account profile: %w", err)
	}
	return profile, nil
}

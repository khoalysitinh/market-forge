package identity

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/khoalysitinh/market-forge/backend/internal/idempotency"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/database"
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

type updateProfileInput struct {
	Bio *string `json:"bio"`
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

// UpdateProfile handles PATCH /api/v1/me/profile. The owner comes from the authenticated session.
func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	var in updateProfileInput
	if err := httpserver.DecodeJSON(w, r, &in); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	if in.Bio == nil {
		httpserver.WriteError(w, r, apperr.New(apperr.KindInvalid, "BIO_REQUIRED", "Bio must be a string"))
		return
	}
	if utf8.RuneCountInString(*in.Bio) > 300 {
		httpserver.WriteError(w, r, apperr.New(apperr.KindInvalid, "BIO_TOO_LONG", "Bio must be 300 characters or fewer"))
		return
	}
	key := r.Header.Get(idempotency.HeaderName)
	if err := idempotency.ValidateKey(key); err != nil {
		httpserver.WriteError(w, r, err)
		return
	}
	profile, err := h.svc.updateBio(r.Context(), mustAuth(r.Context()).user, strings.TrimSpace(*in.Bio), key)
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

func (s *Service) updateBio(ctx context.Context, user User, bio, key string) (accountProfile, error) {
	err := database.WithTx(ctx, s.db, func(tx *sql.Tx) error {
		_, _, err := idempotency.Run(ctx, tx, s.now(), user.ID, "profile.bio.update", key, struct {
			Bio string `json:"bio"`
		}{Bio: bio}, func() (int64, error) {
			_, err := tx.ExecContext(ctx, `UPDATE users SET bio = NULLIF(?, '') WHERE id = ? AND status = 'ACTIVE'`, bio, user.ID)
			return user.ID, err
		})
		return err
	})
	if err != nil {
		return accountProfile{}, fmt.Errorf("update account bio: %w", err)
	}
	return s.accountProfile(ctx, user)
}

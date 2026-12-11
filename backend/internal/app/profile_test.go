package app

import (
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestProfileRequiresSession(t *testing.T) {
	handler, err := NewHandler(Deps{BcryptCost: 4, Log: slog.Default()})
	if err != nil {
		t.Fatal(err)
	}
	res := httptest.NewRecorder()
	handler.ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/api/v1/me/profile", nil))
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("got HTTP %d, want 401: %s", res.Code, res.Body.String())
	}
	patch := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPatch, "/api/v1/me/profile", nil)
	handler.ServeHTTP(patch, request)
	if patch.Code != http.StatusUnauthorized {
		t.Fatalf("PATCH got HTTP %d, want 401: %s", patch.Code, patch.Body.String())
	}
}

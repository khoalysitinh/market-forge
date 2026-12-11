//go:build integration

package integration

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"strings"
	"testing"
	"time"
)

func TestSignupProofAndResume(t *testing.T) {
	e := startEnv(t)
	anon := &client{e: e}
	now := time.Now().UTC()
	email := fmt.Sprintf("proof%d@gmail.com", now.UnixNano())
	res, err := e.db.Exec(`INSERT INTO signup_registrations (email,email_canonical,step,email_verified_at,created_at,updated_at) VALUES (?,?,'PENDING_PASSWORD',?,?,?)`, email, email, now, now, now)
	if err != nil {
		t.Fatal(err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		t.Fatal(err)
	}
	token := "test-signup-token"
	sum := sha256.Sum256([]byte(token))
	tokenHash := hex.EncodeToString(sum[:])
	if _, err = e.db.Exec(`INSERT INTO signup_sessions (token_hash,registration_id,created_at,expires_at) VALUES (?,?,?,?)`, tokenHash, id, now, now.Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	cookie := "mf_signup=" + token
	password := "correct horse battery staple"
	// A fresh session cannot inherit the registration's older email proof.
	expectError(t, anon.do("POST", "/api/v1/auth/signup/password", map[string]string{"password": password}, "Cookie", cookie), 401, "SIGNUP_SESSION_INVALID")
	status := anon.do("GET", "/api/v1/auth/signup/status", nil, "Cookie", cookie)
	expectStatus(t, status, 200)
	if !strings.Contains(string(status.body), "VERIFY_EMAIL") {
		t.Fatal(string(status.body))
	}
	code := "123456"
	mac := hmac.New(sha256.New, []byte("integration-only-code-secret-32-bytes"))
	fmt.Fprintf(mac, "%d:%s", id, code)
	if _, err = e.db.Exec(`INSERT INTO email_verifications (registration_id,code_hash,sent_at,expires_at,created_at) VALUES (?,?,?,?,?)`, id, hex.EncodeToString(mac.Sum(nil)), now, now.Add(10*time.Minute), now); err != nil {
		t.Fatal(err)
	}
	expectError(t, anon.do("POST", "/api/v1/auth/signup/verify-email", map[string]string{"code": "000000"}, "Cookie", cookie), 400, "INVALID_PASSCODE")
	expectStatus(t, anon.do("POST", "/api/v1/auth/signup/verify-email", map[string]string{"code": code}, "Cookie", cookie), 200)
	expectStatus(t, anon.do("POST", "/api/v1/auth/signup/password", map[string]string{"password": password}, "Cookie", cookie), 200)
	expectError(t, anon.do("POST", "/api/v1/auth/login", map[string]string{"identifier": email, "password": "wrong password"}), 401, "INVALID_CREDENTIALS")
	login := anon.do("POST", "/api/v1/auth/login", map[string]string{"identifier": email, "password": password})
	expectStatus(t, login, 200)
	var signupCookie string
	for _, c := range (&http.Response{Header: login.header}).Cookies() {
		if c.Name == "mf_session" && c.Value != "" {
			t.Fatal("unfinished registration received member session")
		}
		if c.Name == "mf_signup" {
			signupCookie = "mf_signup=" + c.Value
		}
	}
	if signupCookie == "" {
		t.Fatal("no resume cookie")
	}
	body := map[string]any{"country_code": "VN", "display_name": "Nguyen An", "phone": "0912345678", "birthday": "1995-04-23", "accept_terms": true, "terms_version": "2026-12-04", "privacy_version": "2026-12-04"}
	completed := anon.do("POST", "/api/v1/auth/signup/complete", body, "Cookie", signupCookie)
	expectStatus(t, completed, 201)
	var memberToken string
	for _, c := range (&http.Response{Header: completed.header}).Cookies() {
		if c.Name == "mf_session" {
			memberToken = c.Value
		}
	}
	if memberToken == "" {
		t.Fatal("no member cookie")
	}
	expectError(t, anon.do("POST", "/api/v1/auth/signup/complete", body, "Cookie", signupCookie), 401, "SIGNUP_SESSION_INVALID")
	member := &client{e: e, session: memberToken}
	expectStatus(t, member.do("GET", "/api/v1/auth/me", nil), 200)
	readProfile := func() map[string]any {
		t.Helper()
		result := member.do("GET", "/api/v1/me/profile", nil)
		expectStatus(t, result, 200)
		if result.header.Get("Cache-Control") != "no-store" {
			t.Fatal("private profile must not be cached")
		}
		var profile map[string]any
		result.decode(t, &profile)
		return profile
	}
	profile := readProfile()
	if profile["email"] != email || profile["email_verified"] != true ||
		profile["phone_e164"] != "+84912345678" || profile["phone_verified"] != false || profile["country_code"] != "VN" || profile["birthday"] != "1995-04-23" {
		t.Fatalf("profile does not reflect signup: %+v", profile)
	}
	if id, ok := profile["public_id"].(string); !ok || id == "" || len(profile) != 7 {
		t.Fatalf("unexpected profile payload: %+v", profile)
	}
	// Email login works; a phone must first be verified.
	expectStatus(t, anon.do("POST", "/api/v1/auth/login", map[string]string{"identifier": email, "password": password}), 200)
	expectError(t, anon.do("POST", "/api/v1/auth/login", map[string]string{"identifier": "+84912345678", "password": password}), 401, "INVALID_CREDENTIALS")
	if _, err = e.db.Exec(`UPDATE users SET phone_verified_at=? WHERE email_canonical=?`, now, email); err != nil {
		t.Fatal(err)
	}
	if readProfile()["phone_verified"] != true {
		t.Fatal("profile did not reflect verified phone")
	}
	expectStatus(t, anon.do("POST", "/api/v1/auth/login", map[string]string{"identifier": "0912345678", "country_code": "VN", "password": password}), 200)
	if _, err = e.db.Exec(`UPDATE users SET status='DISABLED' WHERE email_canonical=?`, email); err != nil {
		t.Fatal(err)
	}
	expectError(t, member.do("GET", "/api/v1/auth/me", nil), 401, "UNAUTHENTICATED")
	expectError(t, member.do("GET", "/api/v1/me/profile", nil), 401, "UNAUTHENTICATED")
	expectError(t, anon.do("POST", "/api/v1/auth/login", map[string]string{"identifier": email, "password": password}), 401, "INVALID_CREDENTIALS")
}

func TestProfileBioUpdate(t *testing.T) {
	e := startEnv(t)
	user := e.newUser("bio_editor")
	noCSRF := &client{e: e, session: user.session}
	expectError(t, noCSRF.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": "no csrf"}), 403, "CSRF_TOKEN_INVALID")

	bio := strings.Repeat("ạ", 299) + "🙂"
	updated := user.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": bio}, "Idempotency-Key", "bio-edit-1")
	expectStatus(t, updated, 200)
	if updated.header.Get("Cache-Control") != "no-store" {
		t.Fatal("private profile must not be cached")
	}
	var profile map[string]any
	updated.decode(t, &profile)
	if profile["bio"] != bio {
		t.Fatalf("updated bio mismatch: got %v", profile["bio"])
	}

	// A retry with the same key and body is safe; changing the payload with
	// that key is rejected by the shared idempotency contract.
	expectStatus(t, user.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": bio}, "Idempotency-Key", "bio-edit-1"), 200)
	expectError(t, user.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": "different"}, "Idempotency-Key", "bio-edit-1"), 409, "IDEMPOTENCY_KEY_REUSED")
	expectError(t, user.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": strings.Repeat("🙂", 301)}, "Idempotency-Key", "bio-too-long"), 400, "BIO_TOO_LONG")
	expectError(t, user.do("PATCH", "/api/v1/me/profile", map[string]any{"bio": nil}, "Idempotency-Key", "bio-null"), 400, "BIO_REQUIRED")

	cleared := user.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": "  Xin chào  "}, "Idempotency-Key", "bio-trim")
	expectStatus(t, cleared, 200)
	cleared.decode(t, &profile)
	if profile["bio"] != "Xin chào" {
		t.Fatalf("bio should be trimmed, got %v", profile["bio"])
	}
	empty := user.do("PATCH", "/api/v1/me/profile", map[string]string{"bio": ""}, "Idempotency-Key", "bio-clear")
	expectStatus(t, empty, 200)
	empty.decode(t, &profile)
	if profile["bio"] != nil {
		t.Fatalf("empty bio should clear stored bio, got %v", profile["bio"])
	}
}

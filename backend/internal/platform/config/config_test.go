package config

import "testing"

func TestCookieSecureDefaultsAndValidation(t *testing.T) {
	for key, value := range map[string]string{
		"MF_DATABASE_DSN": "test:test@tcp(127.0.0.1:3306)/marketforge",
		"MF_SESSION_TTL":  "168h",
		"MF_SMTP_PORT":    "587",
		"MF_BCRYPT_COST":  "12",
	} {
		t.Setenv(key, value)
	}

	t.Setenv("MF_COOKIE_SECURE", "")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.CookieSecure {
		t.Fatal("expected secure cookies by default")
	}

	t.Setenv("MF_COOKIE_SECURE", "false")
	cfg, err = Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.CookieSecure {
		t.Fatal("expected explicit false to support local HTTP development")
	}

	t.Setenv("MF_COOKIE_SECURE", "tru")
	if _, err := Load(); err == nil {
		t.Fatal("expected invalid cookie security setting to be rejected")
	}
}

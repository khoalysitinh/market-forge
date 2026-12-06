package identity

import (
	"testing"
	"time"
)

func TestAttemptLimiterEnforcesWindowAndExpiresEntries(t *testing.T) {
	limiter := newAttemptLimiter()
	now := time.Date(2026, 12, 5, 0, 0, 0, 0, time.UTC)
	limiter.now = func() time.Time { return now }

	if !limiter.allow("login:ip:one", 2) || !limiter.allow("login:ip:one", 2) {
		t.Fatal("expected requests within limit to pass")
	}
	if limiter.allow("login:ip:one", 2) {
		t.Fatal("expected request above limit to be rejected")
	}
	now = now.Add(authRateWindow)
	if !limiter.allow("login:ip:one", 2) {
		t.Fatal("expected bucket to reset after the window")
	}
}

func TestAttemptLimiterBoundsUniqueKeys(t *testing.T) {
	limiter := newAttemptLimiter()
	limiter.buckets = make(map[string]rateBucket, maxRateLimitEntries)
	for i := 0; i < maxRateLimitEntries; i++ {
		limiter.buckets[string(rune(i+1))] = rateBucket{started: time.Now(), count: 1}
	}
	if limiter.allow("new-key", 1) {
		t.Fatal("expected new keys to fail closed at the capacity limit")
	}
}

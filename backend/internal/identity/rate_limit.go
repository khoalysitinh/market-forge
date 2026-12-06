package identity

import (
	"crypto/sha256"
	"encoding/hex"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
)

const authRateWindow = time.Minute
const maxRateLimitEntries = 20_000

type rateBucket struct {
	started time.Time
	count   int
}

// attemptLimiter is a bounded, per-process guard for unauthenticated auth
// endpoints. Deployments with multiple API instances should also rate limit
// at the shared gateway.
type attemptLimiter struct {
	mu        sync.Mutex
	buckets   map[string]rateBucket
	now       func() time.Time
	lastSweep time.Time
}

func newAttemptLimiter() *attemptLimiter {
	return &attemptLimiter{buckets: make(map[string]rateBucket), now: time.Now}
}

func (l *attemptLimiter) allow(key string, limit int) bool {
	now := l.now()
	l.mu.Lock()
	defer l.mu.Unlock()
	if now.Sub(l.lastSweep) >= authRateWindow {
		for k, bucket := range l.buckets {
			if now.Sub(bucket.started) >= authRateWindow {
				delete(l.buckets, k)
			}
		}
		l.lastSweep = now
	}
	bucket, ok := l.buckets[key]
	if !ok {
		if len(l.buckets) >= maxRateLimitEntries {
			return false
		}
		l.buckets[key] = rateBucket{started: now, count: 1}
		return true
	}
	if bucket.count >= limit {
		return false
	}
	bucket.count++
	l.buckets[key] = bucket
	return true
}

func (h *Handler) allowAuthAttempt(w http.ResponseWriter, r *http.Request, action string, ipLimit int, account string, accountLimit int) bool {
	ip := r.RemoteAddr
	if host, _, err := net.SplitHostPort(ip); err == nil {
		ip = host
	}
	allowed := h.limiter.allow(action+":ip:"+digestLimitKey(ip), ipLimit)
	if account != "" && accountLimit > 0 {
		allowed = h.limiter.allow(action+":account:"+digestLimitKey(strings.ToLower(strings.TrimSpace(account))), accountLimit) && allowed
	}
	if !allowed {
		httpserver.WriteRateLimited(w, r)
	}
	return allowed
}

func digestLimitKey(value string) string {
	sum := sha256.Sum256([]byte(value))
	return hex.EncodeToString(sum[:])
}

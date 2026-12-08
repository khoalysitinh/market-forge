package identity

import (
	"regexp"
	"unicode/utf8"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
)

const (
	minSignupPasswordLen = 8
	maxSignupPasswordLen = 64
)

var (
	errInvalidSignupPassword = apperr.New(apperr.KindInvalid, "INVALID_PASSWORD",
		"Password must be at least 8 characters and include uppercase, lowercase, a number and a special character")
	signupPasswordUppercase = regexp.MustCompile(`[A-Z]`)
	signupPasswordLowercase = regexp.MustCompile(`[a-z]`)
	signupPasswordNumber    = regexp.MustCompile(`[0-9]`)
	signupPasswordSpecial   = regexp.MustCompile(`[^A-Za-z0-9\s\p{Z}]`)
)

func validSignupPassword(password string) bool {
	runeCount := utf8.RuneCountInString(password)
	if runeCount < minSignupPasswordLen || runeCount > maxSignupPasswordLen || len(password) > maxPasswordBytes {
		return false
	}

	return signupPasswordUppercase.MatchString(password) &&
		signupPasswordLowercase.MatchString(password) &&
		signupPasswordNumber.MatchString(password) &&
		signupPasswordSpecial.MatchString(password)
}

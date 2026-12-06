package identity

import "testing"

func TestSignupNextStepRequiresSessionProof(t *testing.T) {
	tests := []struct {
		step, proof, want string
		denied            bool
	}{
		{"PENDING_EMAIL", "NONE", "VERIFY_EMAIL", false},
		{"PENDING_PASSWORD", "NONE", "VERIFY_EMAIL", false},
		{"PENDING_PASSWORD", "EMAIL", "PENDING_PASSWORD", false},
		{"PENDING_PROFILE", "NONE", "VERIFY_EMAIL", false},
		{"PENDING_PROFILE", "EMAIL", "", true},
		{"PENDING_PROFILE", "PASSWORD", "PENDING_PROFILE", false},
	}
	for _, tt := range tests {
		t.Run(tt.step+"/"+tt.proof, func(t *testing.T) {
			got, err := signupNextStep(tt.step, tt.proof)
			if (err != nil) != tt.denied || got != tt.want {
				t.Fatalf("got %q, %v", got, err)
			}
		})
	}
}
func TestLoginIdentifier(t *testing.T) {
	tests := []struct {
		input LoginInput
		want  string
		email bool
	}{
		{LoginInput{Identifier: " Foo@Gmail.com "}, "foo@gmail.com", true},
		{LoginInput{Identifier: "0912345678", CountryCode: "VN"}, "+84912345678", false},
		{LoginInput{Identifier: "+84912345678"}, "+84912345678", false},
		{LoginInput{Identifier: "0912345678"}, "", false},
		{LoginInput{Identifier: "my_username"}, "", false},
	}
	for _, tt := range tests {
		got, email := loginIdentifier(tt.input)
		if got != tt.want || email != tt.email {
			t.Errorf("%+v: %q, %v", tt.input, got, email)
		}
	}
}

import { LoginPage } from "./LoginPage";
import { SignupPage } from "./SignupPage";
import type { AuthMode } from "./shared";

export function AuthPage({ mode }: { mode: AuthMode }) {
  return mode === "login" ? <LoginPage /> : <SignupPage mode={mode} />;
}

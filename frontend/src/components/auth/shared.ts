import { authPath } from "../../lib/authNavigation";
export type AuthMode = "login" | "signup" | "signup-verify-email" | "signup-password" | "signup-profile";

export const signupInputClass = "tf-field min-h-14";
export const signupButtonClass = "tf-button min-h-13 w-full text-base";

export function navigateSignup(path: "/signup" | "/signup/verify-email" | "/signup/password" | "/signup/profile", replace = false) {
  window.history[replace ? "replaceState" : "pushState"](null, "", authPath(path));
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function navigateSignupStep(step: string, replace = false) {
  navigateSignup(step === 'PENDING_PROFILE' ? '/signup/profile' : step === 'PENDING_PASSWORD' ? '/signup/password' : '/signup/verify-email', replace);
}

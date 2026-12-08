import { authPath } from "../../lib/authNavigation";
export type AuthMode = "login" | "signup" | "signup-verify-email" | "signup-password" | "signup-profile";

export const signupInputClass = "min-h-14 w-full min-w-0 rounded-[10px] border border-tech-ice/25 bg-tech-dark px-3.5 text-base text-tech-ice placeholder:text-tech-ice/55 hover:border-tech-ice/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-blue aria-invalid:border-tech-pink";
export const signupButtonClass = "min-h-13 w-full rounded-[10px] border border-transparent bg-tech-blue px-4 text-base font-semibold text-white hover:bg-tech-blue/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice";

export function navigateSignup(path: "/signup" | "/signup/verify-email" | "/signup/password" | "/signup/profile", replace = false) {
  window.history[replace ? "replaceState" : "pushState"](null, "", authPath(path));
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function navigateSignupStep(step: string, replace = false) {
  navigateSignup(step === 'PENDING_PROFILE' ? '/signup/profile' : step === 'PENDING_PASSWORD' ? '/signup/password' : '/signup/verify-email', replace);
}

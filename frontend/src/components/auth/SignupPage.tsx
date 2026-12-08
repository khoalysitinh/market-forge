import { useEffect, useState, type FormEvent } from "react";
import { getSignupStatus, startSignup, signupError } from "../../api/signup";
import { SignupDetailsForm } from "./SignupDetailsForm";
import { SignupPasscodeForm } from "./SignupPasscodeForm";
import { navigateSignup, navigateSignupStep, signupButtonClass, signupInputClass, type AuthMode } from "./shared";

export function SignupPage({ mode }: { mode: Exclude<AuthMode, "login"> }) {
  const [readyMode, setReadyMode] = useState<string>('');
  const [statusError, setStatusError] = useState('');
  useEffect(() => {
    if (mode === 'signup') return;
    const controller = new AbortController();
    setStatusError('');
    getSignupStatus(controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setEmail(result.email);
      const expected = result.next_step === 'PENDING_PROFILE' ? 'signup-profile' : result.next_step === 'PENDING_PASSWORD' ? 'signup-password' : 'signup-verify-email';
      if (mode !== expected) navigateSignupStep(result.next_step, true);
      else setReadyMode(mode);
    }).catch(error => { if (!controller.signal.aborted) setStatusError(signupError(error)); });
    return () => controller.abort();
  }, [mode]);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const verifying = mode === "signup-verify-email";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const emailInput = event.currentTarget.elements.namedItem("email");
    if (!(emailInput instanceof HTMLInputElement)) return;
    if (!emailInput.validity.valid || !emailInput.value.toLowerCase().endsWith("@gmail.com")) {
      setHasError(true);
      emailInput.focus();
      return;
    }
    if (pending) return;
    const submittedEmail = emailInput.value.trim();
    setPending(true); setMessage("");
    try {
      const result = await startSignup(submittedEmail);
      setEmail(submittedEmail); setHasError(false);
      navigateSignupStep(result.next_step);
    } catch (error) { setMessage(signupError(error)); }
    finally { setPending(false); }
  }

  return (
    <div lang="vi" className="relative isolate flex min-h-svh flex-col bg-tech-dark text-tech-ice [color-scheme:dark]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(0,123,167,0.22),transparent_57%)]" />
      <header className="mx-auto flex w-full max-w-6xl px-5 py-6 sm:px-10 sm:py-8">
        <a href="/" aria-label="Market Forge, trang chủ" className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice">
          <img src="/images/market-forge-logo-full.png" alt="Market Forge" width="1936" height="350" className="h-auto w-40 sm:w-48" />
        </a>
      </header>

      <div className="grid flex-1 place-items-start justify-items-center px-4 pt-8 pb-12 sm:place-items-center sm:py-12">
        <section aria-labelledby="signup-title" className="w-full min-w-0 max-w-[440px] overflow-hidden rounded-2xl border border-tech-ice/15 bg-forge-surface shadow-[0_24px_100px_rgba(0,0,0,0.4)]">
          <div aria-hidden="true" className="h-0.5 bg-linear-to-r from-tech-blue via-tech-blue/65 to-tech-pink/65" />
          <div className="px-6 pt-8 pb-6 sm:px-9 sm:pt-9 sm:pb-7">
            <h1 id="signup-title" className="text-[2rem] leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              {mode === "signup-profile" ? "Thông tin của bạn" : mode === "signup-password" ? "Tạo mật khẩu" : verifying ? "Xác nhận Gmail" : "Tạo tài khoản"}
            </h1>

            {mode !== 'signup' && (readyMode !== mode || statusError) ? <div className="mt-7 space-y-4">
              <p role={statusError ? 'alert' : 'status'} className="text-sm leading-6">{statusError || 'Đang kiểm tra tiến độ đăng ký…'}</p>
              {statusError && <><button type="button" onClick={() => navigateSignup('/signup', true)} className={signupButtonClass}>Tiếp tục bằng mã Gmail</button><a href="/login" className="block min-h-11 text-sm underline">Đã đặt mật khẩu? Đăng nhập để tiếp tục</a></>}
            </div> : mode === "signup-password" || mode === "signup-profile" ? <SignupDetailsForm key={mode} mode={mode} email={email} /> : verifying ? <SignupPasscodeForm email={email} /> : <form onSubmit={submit} noValidate className="mt-7 space-y-5">
              <div className="grid gap-2">
                <label htmlFor="signup-email" className="text-sm font-medium">Email Address</label>
                <input
                  id="signup-email"
                  name="email"
                  disabled={pending}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={254}
                  defaultValue={email}
                  onChange={() => setHasError(false)}
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? "signup-feedback" : undefined}
                  placeholder="Email"
                  className={signupInputClass}
                />
                {hasError && (
                  <p id="signup-feedback" role="alert" className="text-sm leading-relaxed text-tech-ice/85">
                    Nhập địa chỉ Gmail hợp lệ, ví dụ ten@gmail.com.
                  </p>
                )}
              </div>
              {message && <p role="alert" className="text-sm text-tech-pink">{message}</p>}
              <button type="submit" disabled={pending} className={signupButtonClass}>{pending ? "Đang gửi mã…" : "Đăng ký"}</button>
            </form>}

            <p className="mt-7 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-tech-ice/12 pt-5 text-sm text-tech-ice/70">
              {verifying ? (
                <>
                  Gmail chưa đúng?
                  <button type="button" onClick={() => navigateSignup("/signup", true)} className="min-h-11 rounded-sm font-semibold text-tech-ice underline decoration-tech-blue underline-offset-4 hover:decoration-tech-ice focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice">Đổi email</button>
                </>
              ) : (
                <>
                  Đã có tài khoản?
                  <a href="/login" className="inline-flex min-h-11 items-center rounded-sm font-semibold text-tech-ice underline decoration-tech-blue underline-offset-4 hover:decoration-tech-ice focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice">Đăng nhập</a>
                </>
              )}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

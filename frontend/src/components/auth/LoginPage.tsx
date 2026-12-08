import { ApiError } from "../../api/client";
import { acceptSession, login } from "../../api/auth";
import { getSignupStatus, startSignup, signupError } from "../../api/signup";
import { finishLogin, getReturnTo } from "../../lib/authNavigation";
import { navigateSignup, navigateSignupStep } from "./shared";
import { useEffect, useState, type FormEvent } from "react";
import { LoginProviders } from "./LoginProviders";

type AuthStep = "identifier" | "password";

function isVietnamPhonePrefix(value: string): boolean {
  const normalized = value.replace(/[\s().-]/g, "");
  return /^(?:0\d{0,9}|\+84\d{0,9})$/.test(normalized);
}

export function LoginPage() {
  const [checking, setChecking] = useState(true);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState<AuthStep>("identifier");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    getSignupStatus(controller.signal).then(result => {
      if (!controller.signal.aborted && result.next_step !== 'VERIFY_EMAIL') navigateSignupStep(result.next_step, true);
    }).catch(() => { /* No usable signup session: keep the normal login form. */ }).finally(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, []);
  const isVNPhone = isVietnamPhonePrefix(identifier.trim());

  function goBack() { window.location.replace(getReturnTo()); }
  function openSignup() { navigateSignup('/signup'); }
  async function resumeSignup() {
    if (pending || checking) return;
    setPending(true); setMessage('');
    try { const result = await startSignup(identifier.trim()); navigateSignupStep(result.next_step); }
    catch (error) { setMessage(signupError(error)); }
    finally { setPending(false); }
  }

  async function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || checking) return;
    setMessage("");
    if (step === "identifier") {
      const value = identifier.trim();
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      const phoneDigits = value.replace(/\D/g, "").length;
      const validPhone = /^\+?[\d\s().-]+$/.test(value) && phoneDigits >= 7 && phoneDigits <= 15;
      if (!(validEmail || validPhone)) {
        setMessage("Enter a valid email address or phone number to continue.");
        return;
      }
      setStep("password");
      return;
    }
    if (!password) { setMessage('Enter your password.'); return; }
    setPending(true);
    try {
      const result = await login({ identifier: identifier.trim(), password, ...(isVNPhone ? { country_code: 'VN' } : {}) });
      setPassword('');
      if ('next_step' in result) { navigateSignupStep(result.next_step); }
      else { acceptSession(result); finishLogin(); }
    } catch (error) {
      setMessage(error instanceof ApiError && error.code === 'INVALID_CREDENTIALS'
        ? 'Email/số điện thoại hoặc mật khẩu không đúng.' : signupError(error));
    } finally { setPending(false); }
  }

  function providerNotice(provider: string) {
    setMessage(`${provider} sign-in is not connected yet. Continue with your email or phone for now.`);
  }

  return <div className="relative min-h-screen bg-[#00050d] text-white">
    <button type="button" onClick={goBack} aria-label="Go back" title="Go back" className="absolute right-4 top-4 z-30 grid size-12 place-items-center text-4xl font-light leading-none text-white transition-colors hover:text-[#a7ebf2] focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a7ebf2] sm:right-6 sm:top-6">
      <span aria-hidden="true">×</span>
    </button>
    <div className="mx-auto grid min-h-screen w-full max-w-[1600px] lg:grid-cols-2">
      <section className="relative flex min-h-[280px] flex-col justify-between overflow-hidden px-6 py-6 sm:min-h-[360px] sm:px-10 sm:py-8 lg:min-h-screen lg:px-12 lg:py-10 xl:px-20">
        <a href="/" aria-label="Market Forge home" className="relative z-10 w-fit"><img src="/images/market-forge-logo-full.png" alt="Market Forge" className="h-9 w-fit object-contain sm:h-11" width="1936" height="350" /></a>
        <div className="absolute inset-0 opacity-70">
          <img src="/images/bannerhero.png" alt="" className="size-full object-cover object-[66%_center]" />
          <div className="absolute inset-0 bg-linear-to-b from-[#00050d]/80 via-[#00050d]/25 to-[#00050d]" />
          <div className="absolute inset-0 bg-linear-to-r from-[#00050d]/35 to-transparent" />
        </div>
        <div className="relative z-10 mt-14 max-w-2xl sm:mt-20 lg:mt-auto lg:pb-[12vh]">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#a7ebf2] sm:text-sm">Market Forge · Trading practice</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-7xl">Return to your practice.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-xl sm:leading-9">Pick up where your group left off. Review the chart, share your reasoning, and keep learning together.</p>
          <div className="mt-7 flex flex-wrap gap-2.5 sm:mt-9">
            {["Synthetic markets", "Private decisions", "Group review"].map((label) => <span key={label} className="rounded-full border border-[#a7ebf2]/20 bg-[#011c40]/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#c8f4f7] sm:text-xs">{label}</span>)}
          </div>
        </div>
        <p className="relative z-10 mt-8 hidden font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 lg:block">A calmer place to practice market decisions.</p>
      </section>

      <section className="flex items-center justify-center bg-[#00050d] px-4 py-6 sm:px-8 sm:py-10 lg:px-10">
        <div className="w-full max-w-[520px] rounded-[1.75rem] bg-white px-6 py-7 text-slate-950 shadow-[0_30px_100px_rgba(0,0,0,0.35)] sm:px-10 sm:py-10 lg:px-11 lg:py-11">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#26658c]">Welcome back</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{step === "password" ? "Enter your password" : "Log in to Market Forge"}</h2>
              <p className="mt-2 text-base leading-6 text-slate-500">{step === "password" ? identifier : "Continue with your email or phone number."}</p>
            </div>
            {step === "password" && <button type="button" disabled={pending || checking} onClick={() => { setStep("identifier"); setPassword(""); setMessage(""); }} className="rounded-full px-3 py-2 text-xs font-semibold text-[#26658c] hover:bg-slate-100">Change</button>}
          </div>

          {step === "identifier" && <LoginProviders onProviderClick={providerNotice} />}

          <form aria-busy={pending} onSubmit={handleContinue} className="mt-5 space-y-4" noValidate>
            {step === "identifier" ? <>
              <label htmlFor="auth-identifier" className="block text-sm font-medium text-slate-600">Email or phone number</label>
              <div className="flex h-16 items-center rounded-xl border border-transparent bg-slate-100 transition focus-within:border-[#54acbf] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#54acbf]/15">
                {isVNPhone && <span className="shrink-0 pl-4 text-sm text-slate-500" aria-label="Việt Nam"><span aria-hidden="true">🇻🇳</span></span>}
                <input id="auth-identifier" disabled={pending || checking} type="text" inputMode={isVNPhone ? "tel" : "email"} autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="Enter your email or phone number" className="h-full min-w-0 flex-1 rounded-xl bg-transparent px-4 text-base text-slate-950 outline-none placeholder:text-slate-400" />
              </div>
            </> : <>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-600">Password</label>
              <div className="flex h-16 items-center rounded-xl border border-transparent bg-slate-100 transition focus-within:border-[#54acbf] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#54acbf]/15">
                <input id="auth-password" disabled={pending || checking} type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password (10+ characters)" className="h-full min-w-0 flex-1 rounded-xl bg-transparent px-4 text-base text-slate-950 outline-none placeholder:text-slate-400" />
                <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} className="mr-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-200">{showPassword ? "Hide" : "Show"}</button>
              </div>
              <button type="button" onClick={() => setMessage("Password recovery will be available when account services are connected.")} className="text-xs font-semibold text-[#26658c] hover:text-[#011c40]">Forgot password?</button>
            </>}

            {message && <p role="status" className="rounded-xl border border-[#54acbf]/25 bg-[#54acbf]/10 px-3 py-2.5 text-xs leading-5 text-[#023859]">{message}</p>}
            <button type="submit" disabled={pending || checking} className="h-16 w-full rounded-full bg-[#54acbf] px-5 text-lg font-semibold text-[#00050d] transition hover:bg-[#a7ebf2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26658c]">{checking ? "Đang kiểm tra phiên…" : pending ? "Đang xử lý…" : step === "password" ? "Log in" : "Continue"}</button>
            {identifier.trim().toLowerCase().endsWith('@gmail.com') && <button type="button" disabled={pending || checking} onClick={() => void resumeSignup()} className="min-h-11 text-sm font-semibold text-[#26658c] underline underline-offset-4">Tiếp tục đăng ký bằng mã Gmail</button>}
            {isVNPhone && <p className="text-xs leading-5 text-slate-500">Số nội địa dùng mã Việt Nam +84. Quốc gia khác nhập số dạng +mã quốc gia. Chỉ đăng nhập được bằng số đã xác nhận SMS; nếu chưa xác nhận, hãy dùng email.</p>}
          </form>

          <p className="mt-7 text-center text-base text-slate-500">Don't have an account?{" "}<a href="#/signup" onClick={(event) => { event.preventDefault(); openSignup(); }} className="font-semibold text-[#26658c] hover:text-[#011c40]">Sign up</a></p>
          <p className="mt-5 text-center text-xs leading-6 text-slate-400">By continuing, you agree to the <button type="button" onClick={() => setMessage("Terms of Use will be available soon.")} className="underline underline-offset-2">Terms of Use</button> and <button type="button" onClick={() => setMessage("Privacy Policy will be available soon.")} className="underline underline-offset-2">Privacy Policy</button>.</p>
        </div>
      </section>
    </div>
  </div>;
}

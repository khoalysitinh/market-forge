import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { signupButtonClass } from "./shared";

export function SignupPasscodeForm({ email }: { email: string }) {
  const [passcode, setPasscode] = useState("");
  const [feedback, setFeedback] = useState<"invalid" | "preview" | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const hasError = feedback === "invalid";
  const maskedEmail = email.slice(0, Math.min(2, email.indexOf("@"))) + "•••@gmail.com";

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  function updatePasscode(nextValue: string, startIndex: number) {
    const digits = nextValue.replace(/[^0-9]/g, "").slice(0, 6 - startIndex);
    if (!digits) return;
    setPasscode((current) => {
      const next = current.padEnd(6, " ").split("");
      [...digits].forEach((digit, offset) => { next[startIndex + offset] = digit; });
      return next.join("").trimEnd();
    });
    setFeedback(null);
    inputRefs.current[Math.min(startIndex + digits.length, 5)]?.focus();
  }

  function clearPasscodeDigit(index: number) {
    setPasscode((current) => {
      const next = current.padEnd(6, " ").split("");
      next[index] = " ";
      return next.join("").trimEnd();
    });
    setFeedback(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === "Backspace" && !passcode[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>, index: number) {
    const pasted = event.clipboardData.getData("text").replace(/[^0-9]/g, "");
    if (!pasted) return;
    event.preventDefault();
    updatePasscode(pasted, index);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passcode.length !== 6 || !/^\d{6}$/.test(passcode)) {
      setFeedback("invalid");
      const firstEmptyIndex = passcode.split("").findIndex((digit) => !/\d/.test(digit));
      inputRefs.current[firstEmptyIndex < 0 ? 0 : firstEmptyIndex]?.focus();
      return;
    }
    setFeedback("preview");
  }

  return <>
    <p className="mt-3 text-sm leading-relaxed text-tech-ice/75">
      Nhập mã 6 chữ số cho <strong className="font-medium text-tech-ice">{maskedEmail}</strong>.
    </p>
    <form onSubmit={submit} noValidate className="mt-7 space-y-5">
      <div className="grid gap-2">
        <span id="signup-passcode-label" className="text-sm font-medium">Mã xác nhận</span>
        <div role="group" aria-labelledby="signup-passcode-label" className="grid grid-cols-6 gap-2 sm:gap-3">
          {Array.from({ length: 6 }, (_, index) => (
            <input
              key={index}
              ref={(element) => { inputRefs.current[index] = element; }}
              id={`signup-passcode-${index + 1}`}
              name={index === 0 ? "passcode" : undefined}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`Chữ số ${index + 1} của mã xác nhận`}
              aria-invalid={hasError || undefined}
              aria-describedby={feedback ? "passcode-feedback" : undefined}
              maxLength={index === 0 ? 6 : 1}
              value={passcode[index] ?? ""}
              onChange={(event) => {
                if (event.target.value === "") clearPasscodeDigit(index);
                else updatePasscode(event.target.value, index);
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
              onPaste={(event) => handlePaste(event, index)}
              className="aspect-square min-w-0 rounded-[10px] border border-tech-ice/25 bg-tech-dark text-center font-mono text-xl tabular-nums text-tech-ice hover:border-tech-ice/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-blue aria-invalid:border-tech-pink"
            />
          ))}
        </div>
        <p className="min-h-5 text-sm text-tech-ice/70" aria-live="polite">
          Bạn chưa nhận được mã?{" "}
          {secondsLeft > 0 ? (
            <span className="font-mono tabular-nums">Gửi lại sau 00:{String(secondsLeft).padStart(2, "0")}</span>
          ) : (
            <button type="button" onClick={() => { setSecondsLeft(30); setFeedback(null); }} className="font-semibold text-tech-ice underline decoration-tech-blue underline-offset-4 hover:decoration-tech-ice focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice">
              Gửi lại mã
            </button>
          )}
        </p>
        {feedback && (
          <p id="passcode-feedback" role={hasError ? "alert" : "status"} className="text-sm leading-relaxed text-tech-ice/85">
            {hasError ? "Nhập đủ 6 chữ số." : "Tính năng gửi và xác thực mã Gmail sẽ được kết nối sau."}
          </p>
        )}
      </div>
      <button type="submit" className={signupButtonClass}>Xác nhận</button>
    </form>
  </>;
}

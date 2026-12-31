import { useState, type FormEvent } from "react";

const SOCIAL_LINKS = [
  { name: "X / Twitter", handle: "Follow the market notes", href: "#" },
  { name: "Discord", handle: "Practice with the community", href: "#" },
  { name: "GitHub", handle: "Explore the project", href: "https://github.com/khoalysitinh/market-forge" },
  { name: "Telegram", handle: "Get session updates", href: "#" },
];

export function AppFooter() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setMessage("Thanks for your interest. Newsletter signup is coming soon; your email was not sent.");
  }

  return (
    <footer className="relative overflow-hidden border-t border-foreground/10 bg-background px-5 pb-6 pt-14 text-muted sm:px-8 sm:pt-16">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-36 size-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 border-b border-foreground/10 pb-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-3">
            <a href="#/" aria-label="TraFyn home" className="inline-flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              <span className="tf-wordmark">TraFyn</span>
            </a>
            <p className="mt-5 max-w-xs text-sm leading-6 text-muted">A calmer place to practice market decisions, sharpen your process, and learn together.</p>
          </div>

          <div className="md:col-span-6">
            <p className="font-sans text-sm font-semibold uppercase tracking-[0.1em] text-foreground">Stay in the loop</p>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">Get occasional product notes and new practice ideas. No market noise, just useful updates.</p>
            <form onSubmit={handleSubmit} className="mt-5 flex max-w-lg flex-col gap-3 sm:flex-row">
              <input
                id="footer-email"
                aria-label="Email address"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => { setEmail(event.target.value); setMessage(""); }}
                placeholder="Your email address"
                className="tf-field min-h-12 flex-1"
              />
              <button type="submit" className="tf-button min-h-12 px-6">
                Send <span aria-hidden="true">→</span>
              </button>
            </form>
            <p aria-live="polite" className="mt-3 min-h-5 text-xs leading-5 text-muted">{message || "Newsletter signup is a preview and is not connected yet."}</p>
          </div>

          <div className="md:col-span-3">
            <p className="font-sans text-sm font-semibold uppercase tracking-[0.1em] text-foreground">Find your people</p>
            <ul className="mt-4 space-y-1">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.name}>
                  {social.href === "#" ? (
                    <span className="flex items-center justify-between gap-3 rounded-md py-2 font-sans text-sm text-muted" title="Coming soon">
                      <span className="transition-colors">{social.name}</span>
                      <span className="font-mono text-[9px] uppercase tracking-wider text-muted">Soon</span>
                    </span>
                  ) : (
                    <a href={social.href} target="_blank" rel="noreferrer" aria-label={`${social.name}: ${social.handle}`} className="flex items-center justify-between gap-3 rounded-md py-2 font-sans text-sm text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                      <span>{social.name}</span><span aria-hidden="true" className="text-primary">↗</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} TraFyn. Built for better decisions.</p>
          <p className="max-w-xl leading-5 sm:text-right">Synthetic market data only · Not real NAS100 · Not financial advice</p>
        </div>
      </div>
    </footer>
  );
}

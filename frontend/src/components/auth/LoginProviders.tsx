function AuthDivider() {
  return <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200"/><span>or continue with email</span><span className="h-px flex-1 bg-slate-200"/></div>;
}

function ProviderButton({ provider, onClick }: { provider: "Google" | "Gmail" | "Passkey"; onClick: () => void }) {
  const mark = provider === "Google" ? <span aria-hidden="true" className="font-sans text-xl font-bold text-[#4285f4]">G</span>
    : provider === "Gmail" ? <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5"><path fill="#4285F4" d="M3 6.8v11.5c0 .9.7 1.7 1.7 1.7h2.1V9.7L3 6.8Z"/><path fill="#34A853" d="M17.2 20h2.1c.9 0 1.7-.8 1.7-1.7V6.8l-3.8 2.9V20Z"/><path fill="#FBBC04" d="M17.2 7.9v3.8l3.8-2.9V7.2c0-1.8-2-2.8-3.4-1.7l-.4.3v2.1Z"/><path fill="#EA4335" d="M4.7 5.5C3.3 4.4 1.3 5.4 1.3 7.2v1.6l3.8 2.9V7.9l-.4-2.1Z"/><path fill="#C5221F" d="m4.7 5.5 7.3 5.6 7.3-5.6v4.4L12 15.5 4.7 9.9V5.5Z"/></svg>
    : <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.8"><circle cx="8" cy="15" r="4"/><path d="m11 12 8-8 2 2-2 2 2 2-3 3-2-2-2 2m-6 2v.01"/></svg>;
  return <button type="button" onClick={onClick} className="relative flex h-14 w-full items-center justify-center gap-3 rounded-full bg-slate-100 px-4 text-base font-medium text-slate-900 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54acbf]">
    <span className="absolute left-5">{mark}</span>
    <span>{provider === "Passkey" ? "Continue with a passkey" : `Continue with ${provider}`}</span>
  </button>;
}

export function LoginProviders({ onProviderClick }: { onProviderClick: (provider: string) => void }) {
  return <div className="mt-7 space-y-3">
    <ProviderButton provider="Passkey" onClick={() => onProviderClick("Passkey")} />
    <ProviderButton provider="Google" onClick={() => onProviderClick("Google")} />
    <ProviderButton provider="Gmail" onClick={() => onProviderClick("Gmail")} />
    <AuthDivider />
  </div>;
}

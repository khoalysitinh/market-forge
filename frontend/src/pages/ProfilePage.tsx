import { useEffect, useState } from 'react';
import { getAccountProfile, restoreSession, useAuthState } from '../api/auth';
import type { AccountProfile, AuthSessionResponse } from '../api/types';
import { CountryFlag } from '../components/CountryFlag';

const joinedDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long' });
const countryNames = new Intl.DisplayNames('vi-VN', { type: 'region' });

const focusStyle = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice';
const actionStyle = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors motion-reduce:transition-none ${focusStyle}`;
const secondaryAction = `${actionStyle} border border-tech-ice/20 bg-tech-ice/5 text-tech-ice hover:border-tech-ice/40 hover:bg-tech-ice/10`;

function SettingsSidebar({ section }: { section: 'profile' | 'security' | 'preferences' }) {
  const links = [
    { id: 'profile', label: 'Hồ sơ', href: '/settings/profile' },
    { id: 'security', label: 'Bảo mật', href: '/settings/security' },
    { id: 'preferences', label: 'Tùy chọn', href: '/settings/preferences' },
  ] as const;

  return (
    <nav aria-label="Cài đặt tài khoản" className="flex gap-1 overflow-x-auto rounded-xl border border-tech-ice/10 bg-forge-surface p-1 sm:flex-col sm:border-0 sm:bg-transparent sm:p-0">
      {links.map((link) => (
        <a key={link.id} href={link.href} aria-current={section === link.id ? 'page' : undefined}
          className={`min-h-11 shrink-0 rounded-lg px-3 py-2.5 text-sm transition-colors motion-reduce:transition-none ${focusStyle} ${section === link.id ? 'bg-tech-ice/10 font-semibold text-tech-ice' : 'text-tech-ice/70 hover:bg-tech-ice/5 hover:text-tech-ice'}`}>
          {link.label}
        </a>
      ))}
      <span aria-disabled="true" className="min-h-11 shrink-0 rounded-lg px-3 py-2.5 text-sm text-tech-pink/90">Vùng nguy hiểm</span>
    </nav>
  );
}

type ContactState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; profile: AccountProfile };

function ContactRow({ kind, value, verified }: {
  kind: 'email' | 'phone' | 'birthday';
  value: string | null;
  verified: boolean;
}) {
  const label = kind === 'email' ? 'Email' : kind === 'phone' ? 'Số điện thoại' : 'Ngày sinh';
  const showVerification = Boolean(value);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_auto] gap-x-3 gap-y-0.5 py-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:grid-rows-1 sm:items-center sm:gap-x-4 sm:py-4">
      <dt className="col-start-1 text-sm font-medium text-tech-ice/70">{label}</dt>
      <dd className="col-start-1 row-start-2 min-w-0 sm:col-start-2 sm:row-start-1">
        {showVerification ? (
          <span className={`block wrap-anywhere font-medium ${kind === 'phone' ? 'font-mono tabular-nums' : ''}`} dir={kind === 'birthday' ? undefined : 'ltr'}>{value}</span>
        ) : (
          <span className="text-sm text-tech-ice/65">Chưa thêm</span>
        )}
      </dd>
      {showVerification && kind !== 'birthday' && (
        <dd className="col-start-2 row-start-2 self-center sm:col-start-3 sm:row-start-1">
          {verified ? (
            <span role="img" aria-label="Đã xác minh" title="Đã xác minh" className="inline-flex size-9 items-center justify-center text-tech-blue">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <path d="m5 12.5 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          ) : (
            <button type="button" disabled className={`${actionStyle} bg-[#00B8D0] text-[#061115] opacity-70`}>Xác minh ngay</button>
          )}
        </dd>
      )}
    </div>
  );
}

function ContactDetails({ session, onProfile }: { session: AuthSessionResponse; onProfile: (profile: AccountProfile) => void }) {
  const [contact, setContact] = useState<ContactState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getAccountProfile(session, controller.signal)
      .then((profile) => {
        if (profile && !controller.signal.aborted) {
          setContact({ status: 'ready', profile });
          onProfile(profile);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setContact({ status: 'error' });
      });
    return () => controller.abort();
  }, [session, attempt]);

  function retry() {
    setContact({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  const profile = contact.status === 'ready' ? contact.profile : null;
  const country = profile?.country_code;
  const countryLabel = country && /^[a-z]{2}$/i.test(country) ? countryNames.of(country.toUpperCase()) : null;

  return (
    <section aria-labelledby="profile-contact" className="rounded-2xl border border-tech-ice/12 bg-forge-surface px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="profile-contact" className="text-lg font-semibold">Tài khoản</h2>
        <button type="button" disabled className={`${secondaryAction} opacity-60`}>Sửa</button>
      </div>
      <div className="mt-3 border-t border-tech-ice/12">
        {contact.status === 'loading' && (
          <p role="status" className="py-4 text-sm text-tech-ice/75">Đang tải thông tin liên hệ…</p>
        )}
        {contact.status === 'error' && (
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <p role="alert" className="text-sm text-tech-ice/80">Chưa tải được thông tin liên hệ.</p>
            <button type="button" className={secondaryAction} onClick={retry}>Thử lại</button>
          </div>
        )}
        {profile && (
          <dl className="divide-y divide-tech-ice/12">
            <ContactRow kind="email" value={profile.email} verified={profile.email_verified} />
            <ContactRow kind="phone" value={profile.phone_e164} verified={profile.phone_verified} />
            <ContactRow kind="birthday" value={profile.birthday} verified={false} />
            <div className="grid gap-0.5 pt-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:pt-4">
              <dt className="text-sm font-medium text-tech-ice/70">Quốc gia</dt>
              <dd className={countryLabel ? 'flex items-center gap-2 font-medium' : 'text-sm text-tech-ice/65'}>
                {countryLabel && country && <CountryFlag code={country} />}
                {countryLabel ?? 'Chưa thêm'}
              </dd>
              <button type="button" disabled className={`${secondaryAction} mt-2 opacity-60 sm:mt-0`}>Sửa</button>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
}

function SignedInProfile({ session }: { session: AuthSessionResponse }) {
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const { user } = session;
  const date = new Date(user.created_at);
  const section = window.location.pathname.endsWith('/security') ? 'security' : window.location.pathname.endsWith('/preferences') ? 'preferences' : 'profile';

  return (
    <div className="grid gap-5 sm:grid-cols-[172px_minmax(0,1fr)] sm:gap-7">
      <aside className="space-y-4">
        <h1 className="px-3 text-lg font-semibold">Cài đặt</h1>
        <SettingsSidebar section={section} />
      </aside>
      <div className="grid min-w-0 gap-3.5 sm:gap-4">
      {section === 'profile' ? <>
      <section aria-labelledby="profile-name" className="relative isolate overflow-hidden rounded-2xl border border-tech-ice/15 bg-forge-surface px-5 py-5 sm:px-6 sm:py-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full bg-linear-to-r from-tech-blue/22 via-tech-blue/5 to-transparent sm:w-4/5" />
        <div aria-hidden="true" className="absolute inset-y-5 left-0 w-0.5 rounded-full bg-tech-blue sm:inset-y-7" />
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center sm:gap-6">
          <div aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-[#087F99] text-xl font-semibold text-white">{user.display_name.trim().slice(0, 1).toLocaleUpperCase()}</div>
          <div className="min-w-0">
            <h2 id="profile-name" className="wrap-anywhere text-[clamp(1.5rem,4vw,2rem)] leading-tight font-semibold tracking-tight">{user.display_name}</h2>
            <p className="mt-1 wrap-anywhere text-sm text-tech-ice/75" translate="no">@{user.username}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-tech-blue/20 px-2.5 py-1 text-cyan-200">Thành viên mới</span>
              {account?.email_verified && <span className="rounded-full bg-tech-blue/20 px-2.5 py-1 text-cyan-200">Email đã xác minh</span>}
            </div>
          </div>
          {!Number.isNaN(date.getTime()) && (
            <div className="flex items-center justify-between gap-3 sm:ml-auto sm:flex-col sm:items-end">
              <p className="text-right text-xs text-tech-ice/70">Tham gia từ {joinedDate.format(date)}</p>
              <button type="button" disabled className={`${secondaryAction} opacity-70`}>Chỉnh sửa hồ sơ</button>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Thống kê hồ sơ" className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
        {['Buổi luyện tập', 'Chuỗi ngày liên tiếp', 'Xếp hạng cộng đồng'].map((label) => (
          <div key={label} className="rounded-xl border border-tech-ice/10 bg-forge-surface px-4 py-3">
            <p className="font-mono text-lg text-tech-ice/60">—</p>
            <p className="text-xs text-tech-ice/65">{label}</p>
          </div>
        ))}
      </section>

      <ContactDetails session={session} onProfile={setAccount} />

      <section aria-labelledby="profile-community" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-tech-ice/12 bg-tech-ice/[0.025] px-4 py-3.5 sm:px-6">
        <div>
          <h2 id="profile-community" className="text-base font-semibold">Luyện tập cùng cộng đồng</h2>
          <p className="mt-1 text-xs text-tech-ice/65">Hoạt động gần đây của bạn sẽ hiện ở đây.</p>
        </div>
        <a href="/community" className={secondaryAction}>
          Khám phá cộng đồng
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </a>
      </section>
      </> : <section className="rounded-2xl border border-tech-ice/12 bg-forge-surface p-6">
        <h2 className="text-lg font-semibold">{section === 'security' ? 'Bảo mật' : 'Tùy chọn'}</h2>
        <p className="mt-2 text-sm text-tech-ice/65">Mục này sẽ có thêm tùy chọn trong phiên bản tiếp theo.</p>
      </section>}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const state = useAuthState();

  return (
    <div data-header-theme="dark" className="min-h-[70svh] bg-tech-dark px-4 pt-[84px] pb-10 text-tech-ice sm:px-6 sm:pt-[96px] sm:pb-16">
      <div className="mx-auto w-full max-w-[1120px]">

        {state.status === 'signed-in' ? (
          <SignedInProfile key={state.session.user.public_id} session={state.session} />
        ) : (
          <section className="grid min-h-44 content-center justify-items-start gap-3 rounded-2xl border border-tech-ice/15 bg-forge-surface p-5 sm:p-7">
            {state.status === 'loading' && <p role="status" className="text-tech-ice/75">Đang tải hồ sơ…</p>}
            {state.status === 'signed-out' && (
              <>
                <h2 className="text-lg font-semibold">Đăng nhập để xem hồ sơ</h2>
                <a href="/login?returnTo=%2Fsettings%2Fprofile" className={`${actionStyle} bg-tech-ice text-tech-dark hover:bg-white`}>Đăng nhập</a>
              </>
            )}
            {state.status === 'error' && (
              <>
                <p role="alert" className="text-tech-ice/85">Chưa tải được hồ sơ. Hãy kiểm tra kết nối và thử lại.</p>
                <button type="button" className={secondaryAction} onClick={() => void restoreSession()}>Thử lại</button>
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

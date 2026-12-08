import { useEffect, useState } from 'react';
import { getAccountProfile, restoreSession, useAuthState } from '../api/auth';
import type { AccountProfile, AuthSessionResponse } from '../api/types';
import { CountryFlag } from '../components/CountryFlag';

const joinedDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long' });
const countryNames = new Intl.DisplayNames('vi-VN', { type: 'region' });
const focusStyle = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice';
const buttonStyle = `inline-flex min-h-11 items-center justify-center rounded-lg bg-tech-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-tech-blue/85 ${focusStyle}`;

type ProfileLoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; profile: AccountProfile };

function PersonalProfile({ session }: { session: AuthSessionResponse }) {
  const [state, setState] = useState<ProfileLoadState>({ status: 'loading' });
  const { user } = session;
  const joined = new Date(user.created_at);

  useEffect(() => {
    const controller = new AbortController();
    void getAccountProfile(session, controller.signal)
      .then(profile => {
        if (!controller.signal.aborted && profile) setState({ status: 'ready', profile });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });
    return () => controller.abort();
  }, [session]);

  const profile = state.status === 'ready' ? state.profile : null;
  const country = profile?.country_code;
  const countryName = country && /^[a-z]{2}$/i.test(country) ? countryNames.of(country.toUpperCase()) : null;

  return (
    <div className="mx-auto w-full max-w-4xl">
      <section aria-labelledby="personal-profile-title" className="overflow-hidden rounded-3xl border border-tech-ice/15 bg-forge-surface shadow-[0_24px_80px_rgba(0,0,0,0.3)]">
        <div aria-hidden="true" className="h-1 bg-linear-to-r from-tech-blue via-cyan-300/70 to-tech-blue/20" />
        <div className="px-5 py-9 sm:px-10 sm:py-12">
          <div className="text-center">
            <div role="img" aria-label={`Ảnh đại diện của ${user.display_name}`} className="mx-auto grid size-28 place-items-center rounded-full border-4 border-tech-dark bg-[#087F99] text-4xl font-semibold text-white shadow-[0_0_0_5px_rgba(0,123,167,0.2)] sm:size-32 sm:text-5xl">
              {user.display_name.trim().slice(0, 1).toLocaleUpperCase()}
            </div>
            <h1 id="personal-profile-title" className="mt-5 wrap-anywhere text-3xl font-semibold tracking-tight sm:text-4xl">{user.display_name}</h1>
            <p className="mt-1 wrap-anywhere text-sm text-tech-ice/65" translate="no">@{user.username}</p>
            <p className="mx-auto mt-5 max-w-2xl whitespace-pre-wrap break-words text-sm leading-6 text-tech-ice/80">
              {profile?.bio?.trim() || (state.status === 'loading' ? 'Đang tải tiểu sử…' : 'Chưa thêm tiểu sử.')}
            </p>
          </div>

          {state.status === 'error' && <p role="alert" className="mt-6 text-center text-sm text-tech-pink">Chưa tải được thông tin hồ sơ.</p>}
          {state.status === 'error' && <div className="mt-3 text-center"><button type="button" onClick={() => void restoreSession()} className="min-h-11 rounded-lg border border-tech-ice/20 px-4 text-sm hover:bg-tech-ice/5">Thử tải lại</button></div>}

          <dl className="mx-auto mt-8 grid max-w-2xl gap-3 border-t border-tech-ice/12 pt-6 sm:grid-cols-2">
            <div className="rounded-xl border border-tech-ice/10 bg-tech-ice/[0.025] px-4 py-3">
              <dt className="text-xs text-tech-ice/60">Ngày tham gia</dt>
              <dd className="mt-1 font-medium">{Number.isNaN(joined.getTime()) ? 'Chưa có thông tin' : joinedDate.format(joined)}</dd>
            </div>
            <div className="rounded-xl border border-tech-ice/10 bg-tech-ice/[0.025] px-4 py-3">
              <dt className="text-xs text-tech-ice/60">Quốc gia</dt>
              <dd className="mt-1 flex min-h-6 items-center gap-2 font-medium">
                {countryName && country && <CountryFlag code={country} />}
                {countryName ?? (state.status === 'loading' ? 'Đang tải…' : 'Chưa thêm')}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex justify-center">
            <a href="/settings/profile" className={buttonStyle}>Chỉnh sửa hồ sơ</a>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PersonalProfilePage() {
  const auth = useAuthState();

  return (
    <div data-header-theme="dark" className="min-h-[70svh] bg-tech-dark px-4 pt-[84px] pb-10 text-tech-ice sm:px-6 sm:pt-[96px] sm:pb-16">
      {auth.status === 'signed-in' ? (
        <PersonalProfile key={auth.session.user.public_id} session={auth.session} />
      ) : (
        <section className="mx-auto grid min-h-52 w-full max-w-4xl content-center justify-items-center gap-3 rounded-2xl border border-tech-ice/15 bg-forge-surface p-6 text-center">
          {auth.status === 'loading' && <p role="status" className="text-tech-ice/75">Đang tải hồ sơ…</p>}
          {auth.status === 'signed-out' && <>
            <h1 className="text-xl font-semibold">Đăng nhập để xem trang cá nhân</h1>
            <a href="/login?returnTo=%2Fprofile" className={buttonStyle}>Đăng nhập</a>
          </>}
          {auth.status === 'error' && <>
            <p role="alert" className="text-tech-ice/85">Chưa tải được hồ sơ. Hãy kiểm tra kết nối và thử lại.</p>
            <button type="button" onClick={() => void restoreSession()} className="min-h-11 rounded-lg border border-tech-ice/20 px-4 text-sm hover:bg-tech-ice/5">Thử lại</button>
          </>}
        </section>
      )}
    </div>
  );
}

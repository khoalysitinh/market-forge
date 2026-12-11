import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, RefObject } from 'react';
import { ApiError } from '../api/client';
import { getAccountProfile, restoreSession, updateAccountBio, useAuthState } from '../api/auth';
import type { AccountProfile, AuthSessionResponse } from '../api/types';
import { CountryFlag } from '../components/CountryFlag';
import { clampBio, countBioChars, PROFILE_BIO_MAX_CHARS } from '../lib/profileBio';

const joinedDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long' });
const countryNames = new Intl.DisplayNames('vi-VN', { type: 'region' });
const focusStyle = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech-ice';
const actionStyle = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors motion-reduce:transition-none ${focusStyle}`;
const primaryAction = `${actionStyle} bg-tech-blue text-white hover:bg-tech-blue/85`;
const secondaryAction = `${actionStyle} border border-tech-ice/20 bg-tech-ice/[0.04] text-tech-ice hover:border-tech-ice/35 hover:bg-tech-ice/[0.08]`;

type ProfileLoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; profile: AccountProfile };

function Icon({ name, className = 'size-4' }: { name: 'copy' | 'check' | 'arrow' | 'user' | 'globe' | 'calendar' | 'id' | 'activity' | 'pencil'; className?: string }) {
  const paths = {
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    id: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M6 16c.6-1.3 3.4-1.3 4 0m3-5h5m-5 4h5" /></>,
    activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
    pencil: <><path d="m15 5 4 4" /><path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4Z" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>{paths[name]}</svg>;
}

const bioErrorMessages: Record<string, string> = {
  BIO_REQUIRED: 'Tiểu sử không hợp lệ. Hãy nhập nội dung hoặc để trống để xóa.',
  BIO_TOO_LONG: 'Tiểu sử vượt quá 300 ký tự. Hãy rút gọn nội dung rồi lưu lại.',
  CSRF_TOKEN_INVALID: 'Phiên bảo mật đã hết hiệu lực. Hãy tải lại trang rồi thử lại.',
  UNAUTHENTICATED: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để lưu tiểu sử.',
  NETWORK_ERROR: 'Không thể kết nối để lưu tiểu sử. Kiểm tra kết nối rồi thử lại.',
};

export function BioEditorDialog({ initialBio, onClose, onSaved, triggerRef }: {
  initialBio: string;
  onClose: () => void;
  onSaved: (profile: AccountProfile) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const [draft, setDraft] = useState(initialBio);
  const [isSaving, setIsSaving] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const idempotencyRef = useRef<{ bio: string; key: string } | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    return () => triggerRef.current?.focus();
  }, [triggerRef]);

  useEffect(() => {
    if (isSaving) dialogRef.current?.focus();
    else if (errorCode) textareaRef.current?.focus();
  }, [isSaving, errorCode]);

  async function saveBio() {
    dialogRef.current?.focus();
    setIsSaving(true);
    setErrorCode(null);
    const previous = idempotencyRef.current;
    const key = previous?.bio === draft ? previous.key : crypto.randomUUID();
    idempotencyRef.current = { bio: draft, key };
    try {
      const updated = await updateAccountBio(draft, key);
      idempotencyRef.current = null;
      onSaved(updated);
      setIsSaving(false);
      onClose();
    } catch (error) {
      setErrorCode(error instanceof ApiError ? error.code : 'NETWORK_ERROR');
      setIsSaving(false);
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!isSaving) onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('textarea:not(:disabled), button:not(:disabled)');
    const first = focusable?.[0];
    const last = focusable?.[focusable.length - 1];
    if (!first || !last) {
      event.preventDefault();
      dialogRef.current?.focus();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleBackdropMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && !isSaving) onClose();
  }

  const count = countBioChars(draft);
  const errorMessage = errorCode ? bioErrorMessages[errorCode] ?? 'Chưa thể lưu tiểu sử. Hãy thử lại sau.' : '';
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain bg-tech-dark/80 p-4 backdrop-blur-sm motion-reduce:transition-none" onMouseDown={handleBackdropMouseDown}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bio-dialog-title" aria-describedby="bio-dialog-description" aria-busy={isSaving} onKeyDown={handleKeyDown} className="w-full max-w-lg rounded-2xl border border-tech-ice/15 bg-forge-surface p-5 shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-blue sm:p-6">
        <h2 id="bio-dialog-title" className="text-xl font-semibold">Chỉnh sửa tiểu sử</h2>
        <p id="bio-dialog-description" className="mt-2 text-sm leading-6 text-tech-ice/65">Chia sẻ đôi điều bạn muốn cộng đồng biết về mình.</p>
        <label htmlFor="profile-bio-editor" className="mt-5 block text-sm font-medium">Tiểu sử</label>
        <textarea
          ref={textareaRef}
          id="profile-bio-editor"
          name="bio"
          value={draft}
          maxLength={PROFILE_BIO_MAX_CHARS}
          disabled={isSaving}
          onChange={(event) => setDraft(clampBio(event.currentTarget.value))}
          className={`mt-2 min-h-36 w-full resize-y rounded-xl border border-tech-ice/15 bg-tech-dark px-3 py-3 text-sm leading-6 text-tech-ice placeholder:text-tech-ice/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-blue disabled:opacity-60 motion-reduce:transition-none`}
          placeholder="Viết tiểu sử của bạn…"
        />
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-tech-ice/55">
          <span>Tối đa {PROFILE_BIO_MAX_CHARS} ký tự</span>
          <span aria-live="polite" aria-label={`${count} trên ${PROFILE_BIO_MAX_CHARS} ký tự`} className={`font-mono tabular-nums ${count === PROFILE_BIO_MAX_CHARS ? 'text-tech-pink' : ''}`}>{count}/{PROFILE_BIO_MAX_CHARS}</span>
        </div>
        {errorMessage && <p role="alert" className="mt-3 rounded-lg border border-tech-pink/30 bg-tech-pink/[0.08] px-3 py-2 text-sm leading-5 text-tech-ice">{errorMessage}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={isSaving} onClick={onClose} className={`${secondaryAction} disabled:cursor-not-allowed disabled:opacity-50`}>Hủy</button>
          <button type="button" disabled={isSaving} onClick={() => void saveBio()} className={`${primaryAction} disabled:cursor-not-allowed disabled:opacity-60`}>
            {isSaving ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Đang tải trang cá nhân" className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <span className="sr-only">Đang tải trang cá nhân…</span>
      <div className="h-56 animate-pulse rounded-2xl border border-tech-ice/10 bg-forge-surface motion-reduce:animate-none lg:row-span-2" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl border border-tech-ice/10 bg-forge-surface motion-reduce:animate-none" />)}
      </div>
      <div className="min-h-64 animate-pulse rounded-2xl border border-tech-ice/10 bg-forge-surface motion-reduce:animate-none" />
    </div>
  );
}

export function ProfileHero({ session, emailVerified, onCopyProfile }: {
  session: AuthSessionResponse;
  emailVerified: boolean | null;
  onCopyProfile: () => void;
}) {
  const { user } = session;
  const initial = user.display_name.trim().slice(0, 1).toLocaleUpperCase('vi-VN') || '?';
  return (
    <section aria-labelledby="personal-profile-title" className="relative isolate overflow-hidden rounded-2xl border border-tech-ice/12 bg-forge-surface">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_0%,rgba(0,123,167,0.18),transparent_42%),radial-gradient(ellipse_at_90%_20%,rgba(255,45,149,0.09),transparent_30%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.13] [background-image:linear-gradient(rgba(219,242,252,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(219,242,252,0.16)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div aria-hidden="true" className="h-28 border-b border-tech-ice/8" />
      <div className="relative -mt-9 flex flex-col gap-5 px-4 pb-5 sm:-mt-10 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-6">
        <div className="flex min-w-0 items-end gap-4">
          <div role="img" aria-label={`Аватар ${user.display_name}`} className="grid size-[76px] shrink-0 place-items-center rounded-2xl border-4 border-forge-surface bg-tech-blue text-3xl font-semibold text-white shadow-[0_0_0_1px_rgba(0,123,167,0.45)] sm:size-20">
            {initial}
          </div>
          <div className="min-w-0 pb-1">
            <h1 id="personal-profile-title" className="wrap-anywhere text-[clamp(1.5rem,4vw,2rem)] leading-tight font-semibold tracking-tight text-tech-ice">{user.display_name}</h1>
            <p className="mt-1 wrap-anywhere text-sm text-tech-ice/65" translate="no">@{user.username}</p>
            <div className="mt-2 min-h-6">
              {emailVerified === true && <span className="inline-flex items-center gap-1.5 rounded-full border border-tech-blue/35 bg-tech-blue/15 px-2.5 py-1 text-xs font-medium text-tech-ice"><Icon name="check" className="size-3.5" /> Email đã xác minh</span>}
              {emailVerified === false && <span className="inline-flex items-center rounded-full border border-tech-ice/15 bg-tech-ice/[0.04] px-2.5 py-1 text-xs text-tech-ice/65">Chưa xác minh</span>}
              {emailVerified === null && <span aria-hidden="true" className="inline-block h-5 w-28 animate-pulse rounded-full bg-tech-ice/10 motion-reduce:animate-none" />}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <a href="/settings/profile" className={primaryAction}>Chỉnh sửa hồ sơ</a>
          <button type="button" onClick={onCopyProfile} className={secondaryAction}><Icon name="copy" />Chia sẻ hồ sơ</button>
        </div>
      </div>
    </section>
  );
}

export function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setFailed(false);
    } catch {
      setCopied(false);
      setFailed(true);
    }
  }
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="min-w-0 break-all font-mono text-sm tabular-nums text-tech-ice/85">{value}</span>
      <button type="button" aria-label={`Sao chép ${label}`} onClick={() => void copy()} className={`grid size-9 shrink-0 place-items-center rounded-lg text-tech-ice/65 transition-colors hover:bg-tech-ice/10 hover:text-tech-ice motion-reduce:transition-none ${focusStyle}`}>
        <Icon name={copied ? 'check' : 'copy'} />
      </button>
      <span className="sr-only" aria-live="polite">{copied ? `Đã sao chép ${label}.` : failed ? `Không thể sao chép ${label}.` : ''}</span>
    </div>
  );
}

export function ProfileIdentity({ session, profile, loadStatus, onCopyProfile, onEditBio, bioEditRef }: {
  session: AuthSessionResponse;
  profile: AccountProfile | null;
  loadStatus: ProfileLoadState['status'];
  onCopyProfile: () => void;
  onEditBio: () => void;
  bioEditRef: RefObject<HTMLButtonElement | null>;
}) {
  const country = profile?.country_code;
  const validCountry = country && /^[a-z]{2}$/i.test(country) ? country.toUpperCase() : null;
  const countryName = validCountry ? countryNames.of(validCountry) : null;
  const joined = new Date(session.user.created_at);
  const joinedLabel = Number.isNaN(joined.getTime()) ? 'Chưa có thông tin' : joinedDate.format(joined);

  return (
    <section aria-labelledby="profile-identity-title" className="rounded-2xl border border-tech-ice/12 bg-forge-surface p-4 sm:p-5 lg:row-span-2">
      <h2 id="profile-identity-title" className="text-base font-semibold">Thông tin cá nhân</h2>
      <p className="mt-1 text-sm text-tech-ice/55">Những gì bạn muốn cộng đồng biết về mình.</p>
      <dl className="mt-5 divide-y divide-tech-ice/10">
        <div className="py-4">
          <dt className="flex items-center justify-between gap-2 text-xs text-tech-ice/55">
            <span className="flex items-center gap-2"><Icon name="user" />Tiểu sử</span>
            <button ref={bioEditRef} type="button" aria-label="Chỉnh sửa tiểu sử" disabled={loadStatus !== 'ready'} onClick={onEditBio} className={`grid min-h-11 min-w-11 place-items-center rounded-lg text-tech-ice/70 transition-colors hover:bg-tech-ice/10 hover:text-tech-ice motion-reduce:transition-none ${focusStyle} disabled:cursor-not-allowed disabled:opacity-40`}>
              <Icon name="pencil" />
            </button>
          </dt>
          <dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-tech-ice/85">
            {loadStatus === 'loading' ? <span className="inline-block h-4 w-36 animate-pulse rounded bg-tech-ice/10 motion-reduce:animate-none" /> : profile?.bio?.trim() || 'Chưa thêm tiểu sử.'}
          </dd>
        </div>
        <div className="py-4">
          <dt className="flex items-center gap-2 text-xs text-tech-ice/55"><Icon name="globe" />Quốc gia</dt>
          <dd className="mt-2 flex min-h-6 items-center gap-2 text-sm font-medium">
            {validCountry && countryName && <CountryFlag code={validCountry} />}
            {loadStatus === 'loading' ? <span className="inline-block h-4 w-24 animate-pulse rounded bg-tech-ice/10 motion-reduce:animate-none" /> : countryName ?? 'Chưa thêm'}
          </dd>
        </div>
        <div className="py-4">
          <dt className="flex items-center gap-2 text-xs text-tech-ice/55"><Icon name="calendar" />Tham gia từ</dt>
          <dd className="mt-2 text-sm font-medium">{Number.isNaN(joined.getTime()) ? joinedLabel : <time dateTime={joined.toISOString()}>{joinedLabel}</time>}</dd>
        </div>
        <div className="py-4">
          <dt className="flex items-center gap-2 text-xs text-tech-ice/55"><Icon name="id" />Mã hồ sơ</dt>
          <dd className="mt-1"><CopyValue value={session.user.public_id} label="mã hồ sơ" /></dd>
        </div>
      </dl>
      <button type="button" onClick={onCopyProfile} className={`mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-tech-ice/70 hover:text-tech-ice ${focusStyle}`}><Icon name="copy" />Sao chép liên kết hồ sơ</button>
    </section>
  );
}

export function DojoOverview({ emailVerified }: { emailVerified: boolean | null }) {
  const cards = [
    { label: 'Hoạt động luyện tập', value: '—', note: 'Chưa có dữ liệu hoạt động', tone: 'text-tech-blue' },
    { label: 'Hồ sơ', value: '—', note: 'Thông tin do bạn chia sẻ', tone: 'text-tech-ice' },
    { label: 'Email', value: emailVerified === null ? '…' : emailVerified ? 'Đã xác minh' : 'Chưa xác minh', note: 'Trạng thái tài khoản', tone: emailVerified ? 'text-tech-ice' : 'text-tech-pink' },
  ];
  return (
    <section aria-labelledby="dojo-overview-title" className="grid gap-4">
      <h2 id="dojo-overview-title" className="sr-only">Tổng quan Dojo</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => <article key={card.label} className="min-w-0 rounded-2xl border border-tech-ice/10 bg-forge-surface p-4">
          <p className={`break-words font-mono text-base font-semibold tabular-nums ${card.tone}`}>{card.value}</p>
          <h3 className="mt-2 text-sm font-medium text-tech-ice">{card.label}</h3>
          <p className="mt-1 text-xs leading-5 text-tech-ice/50">{card.note}</p>
        </article>)}
      </div>
      <section aria-labelledby="profile-activity-title" className="rounded-2xl border border-tech-ice/12 bg-forge-surface p-4 sm:p-5">
        <div className="flex items-center gap-3 border-b border-tech-ice/10 pb-4">
          <span className="grid size-9 place-items-center rounded-lg bg-tech-blue/15 text-tech-ice"><Icon name="activity" /></span>
          <div>
            <h2 id="profile-activity-title" className="font-semibold">Hoạt động gần đây</h2>
            <p className="mt-0.5 text-xs text-tech-ice/55">Nhật ký luyện tập của bạn sẽ xuất hiện tại đây.</p>
          </div>
        </div>
        <div className="grid justify-items-start gap-4 py-7 sm:py-9">
          <div aria-hidden="true" className="grid size-12 place-items-center rounded-xl border border-tech-ice/10 bg-tech-ice/[0.03] text-tech-ice/45"><Icon name="activity" className="size-5" /></div>
          <div>
            <h3 className="font-medium">Bắt đầu phiên luyện tập đầu tiên</h3>
            <p className="mt-1 max-w-lg text-sm leading-6 text-tech-ice/60">Hoạt động của bạn sẽ được ghi lại ở đây khi có dữ liệu luyện tập.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/trade" className={primaryAction}>Vào khu luyện tập <Icon name="arrow" /></a>
            <a href="/community" className={secondaryAction}>Khám phá cộng đồng</a>
          </div>
        </div>
      </section>
    </section>
  );
}

function SignedInProfile({ session }: { session: AuthSessionResponse }) {
  const [state, setState] = useState<ProfileLoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [shareMessage, setShareMessage] = useState('');
  const [bioEditorOpen, setBioEditorOpen] = useState(false);
  const bioEditRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    void getAccountProfile(session, controller.signal)
      .then((profile) => {
        if (controller.signal.aborted) return;
        setState(profile ? { status: 'ready', profile } : { status: 'error' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });
    return () => controller.abort();
  }, [session, attempt]);

  async function shareProfile() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareMessage('Đã sao chép liên kết hồ sơ.');
    } catch {
      setShareMessage('Không thể sao chép liên kết. Hãy sao chép địa chỉ trang trên trình duyệt.');
    }
  }

  const profile = state.status === 'ready' ? state.profile : null;
  const emailVerified = profile?.email_verified ?? null;
  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-tech-blue">Market Forge</p>
          <p className="mt-1 text-sm text-tech-ice/55">Không gian cá nhân của bạn</p>
        </div>
      </div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {state.status === 'loading' && <p role="status" aria-live="polite" className="sr-only">Đang tải thông tin hồ sơ…</p>}
        <div className="order-1 min-w-0 lg:col-start-2 lg:row-start-1">
          <ProfileHero session={session} emailVerified={emailVerified} onCopyProfile={() => void shareProfile()} />
          {state.status === 'error' && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tech-pink/25 bg-tech-pink/[0.06] px-4 py-3">
            <p role="alert" className="text-sm text-tech-ice/85">Chưa tải được thông tin hồ sơ. Hãy kiểm tra kết nối rồi thử lại.</p>
            <button type="button" onClick={() => setAttempt((value) => value + 1)} className={secondaryAction}>Thử lại</button>
          </div>}
        </div>
        <div className="order-2 lg:col-start-1 lg:row-start-1 lg:row-span-2">
          <ProfileIdentity
            session={session}
            profile={profile}
            loadStatus={state.status}
            onCopyProfile={() => void shareProfile()}
            onEditBio={() => setBioEditorOpen(true)}
            bioEditRef={bioEditRef}
          />
        </div>
        <div className="order-3 min-w-0 lg:col-start-2 lg:row-start-2">
          <DojoOverview emailVerified={emailVerified} />
        </div>
      </div>
      <p aria-live="polite" className="sr-only">{shareMessage}</p>
      {bioEditorOpen && profile && <BioEditorDialog
        initialBio={profile.bio ?? ''}
        triggerRef={bioEditRef}
        onClose={() => setBioEditorOpen(false)}
        onSaved={(updated) => setState({ status: 'ready', profile: updated })}
      />}
    </div>
  );
}

export function PersonalProfilePage() {
  const auth = useAuthState();
  return (
    <div data-header-theme="dark" className="min-h-[70svh] bg-tech-dark px-4 pt-[84px] pb-10 text-tech-ice sm:px-6 sm:pt-[96px] sm:pb-16">
      <div className="mx-auto w-full max-w-6xl">
        {auth.status === 'signed-in' && <SignedInProfile key={auth.session.user.public_id} session={auth.session} />}
        {auth.status === 'loading' && <ProfileSkeleton />}
        {auth.status === 'signed-out' && <section aria-labelledby="profile-signin-title" className="mx-auto grid min-h-52 w-full max-w-xl content-center justify-items-center gap-3 rounded-2xl border border-tech-ice/15 bg-forge-surface p-6 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-tech-blue/15 text-tech-ice"><Icon name="user" className="size-6" /></span>
          <h1 id="profile-signin-title" className="text-xl font-semibold">Đăng nhập để xem trang cá nhân</h1>
          <p className="max-w-sm text-sm leading-6 text-tech-ice/60">Hồ sơ, tiểu sử và hoạt động luyện tập sẽ được hiển thị tại đây.</p>
          <a href="/login?returnTo=%2Fprofile" className={primaryAction}>Đăng nhập</a>
        </section>}
        {auth.status === 'error' && <section aria-labelledby="profile-error-title" className="mx-auto grid min-h-52 w-full max-w-xl content-center justify-items-center gap-3 rounded-2xl border border-tech-pink/20 bg-forge-surface p-6 text-center">
          <h1 id="profile-error-title" className="text-xl font-semibold">Chưa tải được trang cá nhân</h1>
          <p role="alert" className="text-sm text-tech-ice/65">Kiểm tra kết nối rồi thử tải lại hồ sơ.</p>
          <button type="button" onClick={() => void restoreSession()} className={secondaryAction}>Thử lại</button>
        </section>}
      </div>
    </div>
  );
}

import { acceptSession } from "../../api/auth";
import { finishLogin } from "../../lib/authNavigation";
import { useState, type FormEvent } from 'react';
import { completeSignup, setSignupPassword, signupError } from '../../api/signup';
import { validatePassword } from '../../lib/passwordValidation';
import { SignupCountrySelect } from './SignupCountrySelect';
import { PasswordInput, PasswordRequirements, PasswordStrengthBar } from './PasswordSecurity';
import { navigateSignup, navigateSignupStep, signupButtonClass, signupInputClass } from './shared';

const countries = [
  ['VN', 'Việt Nam', '+84'], ['US', 'Hoa Kỳ', '+1'], ['CA', 'Canada', '+1'],
  ['GB', 'Vương quốc Anh', '+44'], ['AU', 'Úc', '+61'], ['JP', 'Nhật Bản', '+81'],
  ['KR', 'Hàn Quốc', '+82'], ['SG', 'Singapore', '+65'], ['TH', 'Thái Lan', '+66'],
  ['DE', 'Đức', '+49'], ['FR', 'Pháp', '+33'], ['IN', 'Ấn Độ', '+91'],
] as const;
const version = '2026-12-04';

export function SignupDetailsForm({ mode, email }: { mode: 'signup-password' | 'signup-profile'; email: string }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [country, setCountry] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [createdName, setCreatedName] = useState('');
  const passwordValidation = validatePassword(password, email);
  const birthDatePartial = [birthDay, birthMonth, birthYear].some(Boolean) && ![birthDay, birthMonth, birthYear].every(Boolean);
  const birthDate = birthDay && birthMonth && birthYear
    ? `${birthYear}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}`
    : null;
  const birthDateValid = !birthDate || (() => {
    const year = Number(birthYear);
    const month = Number(birthMonth);
    const day = Number(birthDay);
    const daysInMonth = new Date(year, month, 0).getDate();
    const today = new Date();
    const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    return day >= 1 && day <= daysInMonth && birthDate <= todayDate;
  })();
  const normalizedPhone = phone.replace(/[\s().-]/g, '');
  const phoneLooksValid = /^\+[1-9][0-9]{6,14}$/.test(normalizedPhone) || /^[0-9]{7,15}$/.test(normalizedPhone);
  const ready = mode === 'signup-password'
    ? passwordValidation.isValid && confirmation === password
    : country !== '' && name.trim().length > 0 && [...name.trim()].length <= 64 && phoneLooksValid && accepted && !birthDatePartial && birthDateValid;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending) return;
    setPending(true); setFeedback('');
    try {
      if (mode === 'signup-password') {
        const result = await setSignupPassword(password);
        setPassword(''); setConfirmation('');
        navigateSignupStep(result.next_step);
      } else {
        const result = await completeSignup({ country_code: country, display_name: name.trim(), phone,
          birthday: birthDate, accept_terms: accepted, terms_version: version, privacy_version: version });
        acceptSession(result); setCreatedName(result.user.display_name); finishLogin();
      }
    } catch (error) { setFeedback(signupError(error)); }
    finally { setPending(false); }
  }

  if (createdName) return <div className="mt-7 space-y-5" role="status">
    <p className="text-lg font-semibold">Đăng ký thành công!</p>
    <p className="text-sm leading-6 text-tech-ice/75">Chào {createdName}, tài khoản của bạn đã được tạo và đăng nhập.</p>
    <a href="/" className={`${signupButtonClass} flex items-center justify-center`}>Về trang chủ</a>
  </div>;

  return <form onSubmit={submit} className="mt-7 space-y-5" aria-busy={pending}>
    <p className="text-sm leading-6 text-tech-ice/70">{mode === 'signup-password' ? 'Email đã được xác nhận. Tạo mật khẩu để bảo vệ tài khoản.' : 'Hoàn tất thông tin để bắt đầu sử dụng Market Forge.'}</p>
    <fieldset disabled={pending} className="space-y-5 disabled:opacity-60">
      {mode === 'signup-password' ? <>
        <div className="grid gap-3">
          <PasswordInput id="signup-password" label="Mật khẩu" value={password} visible={showPassword} onChange={setPassword} onToggleVisibility={() => setShowPassword(visible => !visible)} invalid={password.length > 0 && !passwordValidation.isValid} describedBy="password-strength password-rules" />
          <PasswordStrengthBar validation={passwordValidation} />
          <PasswordRequirements rules={passwordValidation.rules} hasTyped={password.length > 0} />
        </div>
        <div className="grid gap-2">
          <PasswordInput id="signup-password-confirm" label="Nhập lại mật khẩu" value={confirmation} visible={showConfirmation} onChange={setConfirmation} onToggleVisibility={() => setShowConfirmation(visible => !visible)} invalid={confirmation !== '' && confirmation !== password} describedBy={confirmation && confirmation !== password ? 'signup-password-confirm-feedback' : undefined} />
          {confirmation && confirmation !== password && <p id="signup-password-confirm-feedback" className="text-sm text-tech-pink">Hai mật khẩu chưa khớp.</p>}
        </div>
      </> : <>
        <div className="grid gap-2"><label htmlFor="signup-country" className="text-sm font-medium">Quốc gia</label>
          <SignupCountrySelect countries={countries} value={country} onChange={([code]) => {
            setCountry(code); setPhone('');
          }} />
        </div>
        <div className="grid gap-2"><label htmlFor="signup-name" className="text-sm font-medium">Họ và tên</label>
          <input id="signup-name" autoComplete="name" required maxLength={64} value={name} onChange={event => setName(event.target.value)} placeholder="Nhập họ và tên" className={signupInputClass} />
        </div>
        <div className="grid gap-2"><label htmlFor="signup-phone" className="text-sm font-medium">Số điện thoại</label>
          <input id="signup-phone" type="tel" autoComplete="tel" required disabled={!country} maxLength={24} value={phone} onChange={event => setPhone(event.target.value)} placeholder={country ? 'Ví dụ 0912345678' : 'Chọn quốc gia trước'} className={signupInputClass} aria-describedby="signup-phone-help" />
          <p id="signup-phone-help" className="text-xs leading-5 text-tech-ice/65">Nhập số nội địa hoặc số quốc tế, ví dụ 0912345678 hoặc +84912345678. Mã quốc gia đã chọn sẽ được dùng để kiểm tra.</p>
        </div>
        <fieldset className="grid gap-2" aria-describedby="signup-birthday-help">
          <legend className="text-sm font-medium">Ngày sinh</legend>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2"><label htmlFor="signup-birthday-day" className="text-xs text-tech-ice/70">Ngày</label>
              <select id="signup-birthday-day" autoComplete="bday-day" value={birthDay} onChange={event => setBirthDay(event.target.value)} className={signupInputClass}>
                <option value="">Ngày</option>{Array.from({ length: birthMonth && birthYear ? new Date(Number(birthYear), Number(birthMonth), 0).getDate() : 31 }, (_, index) => index + 1).map(day => <option key={day} value={String(day)}>{day}</option>)}
              </select>
            </div>
            <div className="grid gap-2"><label htmlFor="signup-birthday-month" className="text-xs text-tech-ice/70">Tháng</label>
              <select id="signup-birthday-month" autoComplete="bday-month" value={birthMonth} onChange={event => {
                const month = event.target.value; setBirthMonth(month);
                if (birthDay && birthYear && month && Number(birthDay) > new Date(Number(birthYear), Number(month), 0).getDate()) setBirthDay('');
              }} className={signupInputClass}>
                <option value="">Tháng</option>{Array.from({ length: 12 }, (_, index) => index + 1).map(month => <option key={month} value={String(month)}>{month}</option>)}
              </select>
            </div>
            <div className="grid gap-2"><label htmlFor="signup-birthday-year" className="text-xs text-tech-ice/70">Năm</label>
              <select id="signup-birthday-year" autoComplete="bday-year" value={birthYear} onChange={event => {
                const year = event.target.value; setBirthYear(year);
                if (birthDay && birthMonth && year && Number(birthDay) > new Date(Number(year), Number(birthMonth), 0).getDate()) setBirthDay('');
              }} className={signupInputClass}>
                <option value="">Năm</option>{Array.from({ length: new Date().getFullYear() - 1899 }, (_, index) => new Date().getFullYear() - index).map(year => <option key={year} value={String(year)}>{year}</option>)}
              </select>
            </div>
          </div>
          {birthDatePartial && <p className="text-sm text-tech-pink">Vui lòng chọn đủ ngày, tháng và năm, hoặc xóa các lựa chọn.</p>}
          {!birthDateValid && <p className="text-sm text-tech-pink">Ngày sinh không hợp lệ hoặc nằm trong tương lai.</p>}
        </fieldset>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6">
          <input type="checkbox" required checked={accepted} onChange={event => setAccepted(event.target.checked)} className="mt-1 size-5 shrink-0 accent-tech-blue focus-visible:outline-2 focus-visible:outline-tech-blue" />
          <span>Tôi đồng ý điều khoản sử dụng và chính sách quyền riêng tư.</span>
        </label>
      </>}
    </fieldset>
    {feedback && <p role="alert" className="text-sm leading-6 text-tech-pink">{feedback}</p>}
    <button type="submit" disabled={!ready || pending} className={`${signupButtonClass} disabled:cursor-not-allowed disabled:opacity-40`}>{pending ? 'Đang xử lý…' : mode === 'signup-password' ? 'Tiếp theo' : 'Xác nhận đăng ký'}</button>
    <button type="button" disabled={pending} onClick={() => navigateSignup('/signup')} className="min-h-11 text-sm text-tech-ice/70 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-tech-blue">Bắt đầu lại từ email</button>
  </form>;
}

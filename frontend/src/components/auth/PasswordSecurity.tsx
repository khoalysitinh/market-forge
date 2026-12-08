import type { ChangeEvent } from 'react';
import type { PasswordRule, PasswordValidation } from '../../lib/passwordValidation';
import { signupInputClass } from './shared';

const levelText = { weak: 'Yếu', fair: 'Trung bình', good: 'Tốt', strong: 'Mạnh' } as const;
const levelColor = { weak: 'bg-tech-pink', fair: 'bg-orange-400', good: 'bg-yellow-300', strong: 'bg-emerald-400' } as const;

export function PasswordInput({ id, label, value, visible, onChange, onToggleVisibility, invalid, describedBy }: {
  id: string;
  label: string;
  value: string;
  visible: boolean;
  onChange: (value: string) => void;
  onToggleVisibility: () => void;
  invalid: boolean;
  describedBy?: string;
}) {
  return <div className="grid gap-2">
    <label htmlFor={id} className="text-sm font-medium">{label}</label>
    <div className="relative">
      <input id={id} type={visible ? 'text' : 'password'} autoComplete="new-password" required value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        className={`${signupInputClass} pr-14`} aria-describedby={describedBy} aria-invalid={invalid} />
      <button type="button" onClick={onToggleVisibility} aria-pressed={visible}
        aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        aria-controls={id}
        className="absolute inset-y-0 right-1 my-auto grid size-11 place-items-center rounded-md text-tech-ice/70 transition-colors duration-200 hover:text-tech-ice focus-visible:outline-2 focus-visible:outline-tech-blue"
        title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5 overflow-visible">
          <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3" fill="currentColor" className={`origin-center transition-transform duration-200 ${visible ? 'scale-100' : 'scale-0'}`} />
          <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
            className="transition-opacity duration-200" style={{ opacity: visible ? 0 : 1 }} />
        </svg>
      </button>
    </div>
  </div>;
}

export function PasswordStrengthBar({ validation }: { validation: PasswordValidation }) {
  const labels = ['weak', 'fair', 'good', 'strong'] as const;
  const activeSegments = validation.score === 0 ? 0 : validation.score;
  return <div id="password-strength" className="grid gap-1.5" aria-live="polite">
    <div className="flex items-center gap-3">
      <div className="grid flex-1 grid-cols-4 gap-1" role="meter" aria-label="Độ mạnh mật khẩu" aria-valuemin={0} aria-valuemax={4} aria-valuenow={validation.score}>
        {labels.map((label, index) => <span key={label} className={`h-1.5 rounded-full transition-colors duration-300 ${index < activeSegments ? levelColor[validation.level] : 'bg-tech-ice/15'}`} />)}
      </div>
      <span className="min-w-20 text-right text-xs font-medium text-tech-ice/75">{levelText[validation.level]}</span>
    </div>
  </div>;
}

export function PasswordRequirements({ rules, hasTyped }: { rules: PasswordRule[]; hasTyped: boolean }) {
  return <ul id="password-rules" aria-live="polite" className="grid gap-2 text-sm">
    {rules.map(rule => {
      const passed = hasTyped && rule.passed;
      return <li key={rule.id} className={`flex items-start gap-2 ${passed ? 'text-emerald-400' : hasTyped ? 'text-tech-pink' : 'text-tech-ice/65'}`}>
      <span aria-hidden="true" className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold leading-none">
        {passed ? '✓' : '×'}
      </span>
      <span>{rule.label}</span>
    </li>;
    })}
  </ul>;
}

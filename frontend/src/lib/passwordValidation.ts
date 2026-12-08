export interface PasswordRule {
  id: string;
  label: string;
  passed: boolean;
}

export interface PasswordValidation {
  rules: PasswordRule[];
  score: 0 | 1 | 2 | 3 | 4;
  level: 'weak' | 'fair' | 'good' | 'strong';
  isValid: boolean;
}

const passwordEncoder = new TextEncoder();

export function validatePassword(password: string, _email: string): PasswordValidation {
  const rules: PasswordRule[] = [
    { id: 'length', label: 'Tối thiểu 8 ký tự', passed: [...password].length >= 8 && [...password].length <= 64 && passwordEncoder.encode(password).length <= 72 },
    { id: 'composition', label: 'Kết hợp chữ hoa, chữ thường, số và ký tự đặc biệt', passed: /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9\s\p{Z}]/u.test(password) },
  ];
  const passedCount = rules.filter(rule => rule.passed).length;
  const isValid = passedCount === rules.length;
  const level = isValid && [...password].length >= 12
    ? 'strong'
    : isValid || passedCount >= 4
      ? 'good'
      : passedCount === 3
        ? 'fair'
        : 'weak';
  const score = Math.min(4, passedCount) as PasswordValidation['score'];

  return { rules, score, level, isValid };
}

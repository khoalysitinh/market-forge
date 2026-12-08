import { ApiError, request } from './client';
import type { AuthSessionResponse, SignupProfileInput, SignupStepResponse, SignupStatusResponse } from './types';

export const getSignupStatus = (signal?: AbortSignal) => request<SignupStatusResponse>('/auth/signup/status', { signal });

export const startSignup = (email: string) => request<SignupStepResponse>('/auth/signup/start', { method: 'POST', body: { email } });
export const verifySignup = (code: string) => request<SignupStepResponse>('/auth/signup/verify-email', { method: 'POST', body: { code } });
export const setSignupPassword = (password: string) => request<SignupStepResponse>('/auth/signup/password', { method: 'POST', body: { password } });
export const completeSignup = (body: SignupProfileInput) => request<AuthSessionResponse>('/auth/signup/complete', { method: 'POST', body });

export function signupError(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Không thể kết nối. Kiểm tra mạng và thử lại.';
  const messages: Record<string, string> = {
    INVALID_GMAIL: 'Nhập địa chỉ @gmail.com hợp lệ.', SIGNUP_CODE_WAIT: 'Vui lòng đợi 60 giây giữa hai lần gửi mã.',
    INVALID_PASSCODE: 'Mã xác nhận chưa đúng. Vui lòng kiểm tra lại.', PASSCODE_EXPIRED: 'Mã đã hết hạn. Hãy gửi lại mã.',
    PASSCODE_ATTEMPTS_EXCEEDED: 'Đã nhập sai quá nhiều lần. Hãy gửi lại mã.',
    SIGNUP_SESSION_INVALID: 'Phiên đăng ký đã hết hạn. Hãy bắt đầu lại từ email.',
    SIGNUP_STEP_CONFLICT: 'Hồ sơ chưa sẵn sàng cho bước này. Hãy bắt đầu lại từ email.',
    SIGNUP_ALREADY_ADVANCED: 'Bạn đã đặt mật khẩu. Hãy đăng nhập để tiếp tục hồ sơ.',
    INVALID_PASSWORD: 'Mật khẩu chưa đáp ứng đủ các yêu cầu bảo mật bên trên.',
    INVALID_PHONE: 'Số điện thoại không hợp lệ hoặc không khớp quốc gia đã chọn.',
    INVALID_BIRTHDAY: 'Ngày sinh không hợp lệ hoặc nằm trong tương lai. Hãy kiểm tra lại ngày, tháng và năm.',
    INVALID_COUNTRY: 'Hãy chọn quốc gia hợp lệ.', INVALID_DISPLAY_NAME: 'Họ tên phải từ 1 đến 64 ký tự.',
    TERMS_ACCEPTANCE_REQUIRED: 'Vui lòng đồng ý điều khoản và chính sách hiện tại.',
    EMAIL_ALREADY_REGISTERED: 'Email đã có tài khoản. Vui lòng đăng nhập.',
  };
  return messages[error.code] ?? 'Chưa thể xử lý yêu cầu. Vui lòng thử lại sau.';
}

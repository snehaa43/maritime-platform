export const DEMO_DEV_OTP_CODE = '123456';

export interface DemoPresetAccount {
  id: 'maritime';
  email: string;
  otpCode: string;
}

export const DEMO_LOGIN_PRESETS: Record<DemoPresetAccount['id'], DemoPresetAccount> = {
  maritime: {
    id: 'maritime',
    email: 'maritime@example.com',
    otpCode: DEMO_DEV_OTP_CODE,
  },
};

export function getPostAuthRoute(role: string, _purpose: 'register' | 'login' = 'login'): string {
  if (role === 'RECRUITER' || role === 'COMPANY_ADMIN') {
    return '/company';
  }
  if (role === 'APPLICANT') {
    return '/profile';
  }
  return '/login';
}

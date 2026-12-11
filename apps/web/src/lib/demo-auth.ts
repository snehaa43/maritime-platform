export const DEMO_DEV_OTP_CODE = '123456';

export interface DemoPresetAccount {
  id: 'marine';
  email: string;
  otpCode: string;
}

export const DEMO_LOGIN_PRESETS: Record<DemoPresetAccount['id'], DemoPresetAccount> = {
  marine: {
    id: 'marine',
    email: 'marine@example.com',
    otpCode: DEMO_DEV_OTP_CODE,
  },
};

export function createDummySignupValues(
  role: 'APPLICANT' | 'RECRUITER',
  uniqueSuffix = String(Date.now()).slice(-6),
): {
  email: string;
  phone: string;
} {
  const prefix = role === 'RECRUITER' ? 'recruiter.new' : 'cadet.new';
  const eightDigits = `${uniqueSuffix.padStart(6, '0')}`.slice(-6);
  return {
    email: `${prefix}.${uniqueSuffix}@example.com`,
    phone: `+919876${eightDigits}`,
  };
}

export function getPostAuthRoute(role: string, _purpose: 'register' | 'login' = 'login'): string {
  if (role === 'RECRUITER' || role === 'COMPANY_ADMIN') {
    return '/company';
  }
  if (role === 'APPLICANT') {
    return '/profile';
  }
  return '/login';
}

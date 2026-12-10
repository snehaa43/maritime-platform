export const DEMO_DEV_OTP_CODE = '123456';

export interface DemoPresetAccount {
  id: 'seafarer' | 'recruiter' | 'seafarer_otp';
  email: string;
  phone: string | null;
  password: string | null;
}

export const DEMO_LOGIN_PRESETS: Record<DemoPresetAccount['id'], DemoPresetAccount> = {
  seafarer: {
    id: 'seafarer',
    email: 'seafarer.demo@example.com',
    phone: '+919876543210',
    password: 'Seafarer@123',
  },
  recruiter: {
    id: 'recruiter',
    email: 'recruiter.demo@example.com',
    phone: '+919876543211',
    password: 'Recruiter@123',
  },
  seafarer_otp: {
    id: 'seafarer_otp',
    email: 'seafarer.otp@example.com',
    phone: null,
    password: null,
  },
};

export function createDummySignupValues(
  role: 'APPLICANT' | 'RECRUITER',
  uniqueSuffix = String(Date.now()).slice(-6),
): {
  email: string;
  phone: string;
  password: string;
} {
  const prefix = role === 'RECRUITER' ? 'recruiter.new' : 'cadet.new';
  const eightDigits = `${uniqueSuffix.padStart(6, '0')}`.slice(-6);
  return {
    email: `${prefix}.${uniqueSuffix}@example.com`,
    phone: `+919876${eightDigits}`,
    password: role === 'RECRUITER' ? 'Recruiter@123' : 'Seafarer@123',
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

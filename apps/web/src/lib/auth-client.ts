'use client';

import { ApiClientError, createApiClient } from '@maritime/contracts';

const DEVICE_STORAGE_KEY = 'mp_device_id';
const PENDING_OTP_STORAGE_KEY = 'mp_pending_otp';

export interface PendingOtpState {
  purpose: 'register' | 'login';
  channel: 'EMAIL' | 'PHONE';
  target: string;
  maskedTarget: string;
  resendCooldownSeconds: number;
  registerPayload?: {
    role: 'APPLICANT' | 'RECRUITER';
    password?: string;
    acceptTerms: boolean;
    acceptRecruiterVisibility: boolean;
  };
}

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export function getOrCreateDeviceId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  let existing = window.localStorage.getItem(DEVICE_STORAGE_KEY);
  if (!existing) {
    existing = window.crypto.randomUUID();
    window.localStorage.setItem(DEVICE_STORAGE_KEY, existing);
  }
  return existing;
}

export function createBrowserApiClient() {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
  return createApiClient({
    baseUrl,
    getCsrfToken: () => readCookie('mp_csrf'),
    getDeviceId: () => getOrCreateDeviceId(),
  });
}

export async function ensureCsrfCookie(): Promise<void> {
  if (readCookie('mp_csrf')) {
    return;
  }
  const client = createBrowserApiClient();
  await client.getCsrfToken();
}

export function savePendingOtpState(state: PendingOtpState): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(PENDING_OTP_STORAGE_KEY, JSON.stringify(state));
}

export function loadPendingOtpState(): PendingOtpState | null {
  if (typeof window === 'undefined') return null;
  const raw = window.sessionStorage.getItem(PENDING_OTP_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingOtpState;
  } catch {
    return null;
  }
}

export function clearPendingOtpState(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(PENDING_OTP_STORAGE_KEY);
}

export function formatApiErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    const details = error.body?.error?.details;
    if (Array.isArray(details) && details.length > 0) {
      return details.map((d) => String(d)).join(' ');
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Unexpected error occurred. Please try again.';
}

'use client';

import { useEffect, useState } from 'react';
import { ApiClientError, type AuthUser, createApiClient } from '@maritime/contracts';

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

let cachedCsrfToken: string | undefined;
let activeRefreshPromise: Promise<boolean> | null = null;
let cachedSessionUser: AuthUser | null = null;
let hasResolvedSessionUser = false;
let activeSessionCheckPromise: Promise<AuthUser | null> | null = null;
const sessionListeners = new Set<(user: AuthUser | null) => void>();

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:4000';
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

export function notifyBrowserSessionChanged(user: AuthUser | null): void {
  cachedSessionUser = user;
  hasResolvedSessionUser = true;
  for (const listener of sessionListeners) {
    listener(user);
  }
}

export async function ensureCsrfCookie(): Promise<void> {
  const existingCookie = readCookie('mp_csrf');
  if (existingCookie) {
    cachedCsrfToken = existingCookie;
    return;
  }
  const client = createApiClient({
    baseUrl: getApiBaseUrl(),
    getDeviceId: () => getOrCreateDeviceId(),
  });
  const res = await client.getCsrfToken();
  cachedCsrfToken = res.data.csrfToken;
}

export async function refreshBrowserSessionOnce(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      await ensureCsrfCookie();
      const rawClient = createApiClient({
        baseUrl: getApiBaseUrl(),
        getCsrfToken: () => readCookie('mp_csrf') ?? cachedCsrfToken,
        getDeviceId: () => getOrCreateDeviceId(),
      });
      const res = await rawClient.refreshSession();
      notifyBrowserSessionChanged(res.data.user);
      return true;
    } catch {
      notifyBrowserSessionChanged(null);
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export function createBrowserApiClient() {
  return createApiClient({
    baseUrl: getApiBaseUrl(),
    getCsrfToken: () => readCookie('mp_csrf') ?? cachedCsrfToken,
    getDeviceId: () => getOrCreateDeviceId(),
    onUnauthorized: refreshBrowserSessionOnce,
  });
}

export async function fetchWithSessionRefresh(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const response = await fetch(input, {
    credentials: 'include',
    ...init,
  });
  if (response.status !== 401) {
    return response;
  }
  const refreshed = await refreshBrowserSessionOnce();
  if (!refreshed) {
    return response;
  }
  return fetch(input, {
    credentials: 'include',
    ...init,
  });
}

export async function resolveBrowserSessionUser(): Promise<AuthUser | null> {
  if (activeSessionCheckPromise) {
    return activeSessionCheckPromise;
  }
  activeSessionCheckPromise = (async () => {
    try {
      const res = await createBrowserApiClient().getMe();
      notifyBrowserSessionChanged(res.data.user);
      return res.data.user;
    } catch {
      notifyBrowserSessionChanged(null);
      return null;
    } finally {
      activeSessionCheckPromise = null;
    }
  })();
  return activeSessionCheckPromise;
}

export function useBrowserSessionUser(): {
  sessionUser: AuthUser | null;
  isCheckingSession: boolean;
} {
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(() => cachedSessionUser);
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(
    () => !hasResolvedSessionUser,
  );

  useEffect(() => {
    let mounted = true;
    const handleUpdate = (nextUser: AuthUser | null) => {
      if (mounted) {
        setSessionUser(nextUser);
        setIsCheckingSession(false);
      }
    };
    sessionListeners.add(handleUpdate);

    void resolveBrowserSessionUser().then((nextUser) => {
      if (mounted) {
        setSessionUser(nextUser);
        setIsCheckingSession(false);
      }
    });

    return () => {
      mounted = false;
      sessionListeners.delete(handleUpdate);
    };
  }, []);

  return { sessionUser, isCheckingSession };
}

export function resetAuthClientMemoryForTests(): void {
  cachedCsrfToken = undefined;
  activeRefreshPromise = null;
  cachedSessionUser = null;
  hasResolvedSessionUser = false;
  activeSessionCheckPromise = null;
  sessionListeners.clear();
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

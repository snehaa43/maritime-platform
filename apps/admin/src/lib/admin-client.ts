'use client';

import { ApiClientError, createApiClient } from '@maritime/contracts';

const ADMIN_DEVICE_STORAGE_KEY = 'mp_admin_device_id';

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export function getOrCreateAdminDeviceId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  let existing = window.localStorage.getItem(ADMIN_DEVICE_STORAGE_KEY);
  if (!existing) {
    existing = window.crypto.randomUUID();
    window.localStorage.setItem(ADMIN_DEVICE_STORAGE_KEY, existing);
  }
  return existing;
}

function getAdminApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:4000';
}

export function createAdminApiClient() {
  return createApiClient({
    baseUrl: getAdminApiBaseUrl(),
    getCsrfToken: () => readCookie('mp_csrf'),
    getDeviceId: () => getOrCreateAdminDeviceId(),
  });
}

export async function ensureAdminCsrfCookie(): Promise<void> {
  if (readCookie('mp_csrf')) {
    return;
  }
  const client = createAdminApiClient();
  await client.getCsrfToken();
}

export function extractTotpSecretFromUri(otpauthUri: string): string | null {
  try {
    const parsed = new URL(otpauthUri);
    return parsed.searchParams.get('secret');
  } catch {
    return null;
  }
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

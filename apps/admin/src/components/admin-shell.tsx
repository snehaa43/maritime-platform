'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import type { AdminMeEnvelope } from '@maritime/contracts';
import { Badge, Button, Card, PortalHeader } from '@maritime/ui';
import { ADMIN_COPY } from '../copy/admin';
import { createAdminApiClient, ensureAdminCsrfCookie } from '../lib/admin-client';

export type AdminUserIdentity = AdminMeEnvelope['data']['user'];

export function AdminShell({
  activePath,
  children,
}: {
  activePath: '/' | '/users' | '/companies' | '/verification' | '/audit-logs';
  children: (adminUser: AdminUserIdentity) => ReactNode;
}) {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<AdminUserIdentity | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const client = createAdminApiClient();
    client
      .adminGetMe()
      .then((res) => {
        if (!cancelled) {
          setAdminUser(res.data.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdminUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout(): Promise<void> {
    try {
      await ensureAdminCsrfCookie();
      const client = createAdminApiClient();
      await client.adminLogout();
    } finally {
      setAdminUser(null);
      router.push('/login');
    }
  }

  const navClass = (path: string) =>
    path === activePath
      ? 'relative py-1 font-semibold text-[#0B2545] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#F59223] transition-colors'
      : 'relative py-1 text-[#1E293B] hover:text-[#0B2545] transition-colors';

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PortalHeader
        brandTitle={ADMIN_COPY.portal.brandTitle}
        brandSubtitle={ADMIN_COPY.portal.brandSubtitle}
        nav={
          adminUser ? (
            <>
              <Link href="/" className={navClass('/')}>
                {ADMIN_COPY.portal.navOverview}
              </Link>
              <Link href="/users" className={navClass('/users')}>
                {ADMIN_COPY.portal.navUsers}
              </Link>
              <Link href="/companies" className={navClass('/companies')}>
                {ADMIN_COPY.portal.navCompanies}
              </Link>
              <Link href="/verification" className={navClass('/verification')}>
                {ADMIN_COPY.portal.navVerification}
              </Link>
              <Link href="/audit-logs" className={navClass('/audit-logs')}>
                {ADMIN_COPY.portal.navAuditLogs}
              </Link>
            </>
          ) : null
        }
        rightSlot={
          adminUser ? (
            <div className="flex items-center gap-2">
              <Badge tone="amber">{adminUser.role}</Badge>
              <Button
                type="button"
                size="md"
                variant="secondary"
                onPress={() => {
                  void handleLogout();
                }}
              >
                {ADMIN_COPY.portal.signOutButton}
              </Button>
            </div>
          ) : null
        }
      />

      <main className="mx-auto max-w-6xl p-6">
        {isLoading ? (
          <Card title={ADMIN_COPY.portal.brandTitle}>
            <p className="text-sm text-[#64748B]">...</p>
          </Card>
        ) : !adminUser ? (
          <Card title={ADMIN_COPY.portal.sessionExpiredTitle}>
            <div className="space-y-4">
              <p className="text-sm text-[#475569]">{ADMIN_COPY.portal.sessionExpiredMessage}</p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white hover:bg-[#133B6A]"
              >
                {ADMIN_COPY.portal.goToLoginCta}
              </Link>
            </div>
          </Card>
        ) : (
          children(adminUser)
        )}
      </main>
    </div>
  );
}

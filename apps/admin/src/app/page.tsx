'use client';

import Link from 'next/link';
import { Badge, Card } from '@maritime/ui';
import { AdminShell } from '../components/admin-shell';
import { ADMIN_COPY } from '../copy/admin';

export default function AdminHomePage() {
  return (
    <AdminShell activePath="/">
      {() => (
        <div className="space-y-6">
          <Card title={ADMIN_COPY.overview.title} subtitle={ADMIN_COPY.overview.subtitle}>
            <Badge tone="navy">{ADMIN_COPY.overview.securityBadge}</Badge>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card title={ADMIN_COPY.overview.usersCardTitle}>
              <p className="mb-4 text-xs text-[#475569]">{ADMIN_COPY.overview.usersCardDesc}</p>
              <Link
                href="/users"
                className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#133B6A]"
              >
                {ADMIN_COPY.overview.openCta}
              </Link>
            </Card>

            <Card title={ADMIN_COPY.overview.companiesCardTitle}>
              <p className="mb-4 text-xs text-[#475569]">{ADMIN_COPY.overview.companiesCardDesc}</p>
              <Link
                href="/companies"
                className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#133B6A]"
              >
                {ADMIN_COPY.overview.openCta}
              </Link>
            </Card>

            <Card title={ADMIN_COPY.overview.auditCardTitle}>
              <p className="mb-4 text-xs text-[#475569]">{ADMIN_COPY.overview.auditCardDesc}</p>
              <Link
                href="/audit-logs"
                className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#133B6A]"
              >
                {ADMIN_COPY.overview.openCta}
              </Link>
            </Card>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

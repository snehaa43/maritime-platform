'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AdminUserDetail } from '@maritime/contracts';
import { AlertBanner, Badge, Card } from '@maritime/ui';
import { AdminShell } from '../../../components/admin-shell';
import { ADMIN_COPY } from '../../../copy/admin';
import { createAdminApiClient, formatApiErrorMessage } from '../../../lib/admin-client';

function UserDetailContent({ userId }: { userId: string }) {
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const client = createAdminApiClient();
    client
      .adminGetUserDetail(userId)
      .then((res) => {
        if (!cancelled) setDetail(res.data);
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(formatApiErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (isLoading) {
    return <Card title={ADMIN_COPY.users.detailTitle}>...</Card>;
  }

  return (
    <Card
      title={ADMIN_COPY.users.detailTitle}
      actions={
        <Link
          href="/users"
          className="text-xs font-semibold text-[#0B2545] underline underline-offset-2"
        >
          {ADMIN_COPY.users.backToListLink}
        </Link>
      }
    >
      {errorMessage ? (
        <AlertBanner tone="error">{errorMessage}</AlertBanner>
      ) : detail ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge tone="navy">{detail.role}</Badge>
            <Badge tone={detail.status === 'ACTIVE' ? 'success' : 'danger'}>{detail.status}</Badge>
          </div>
          <dl className="grid gap-3 text-xs md:grid-cols-2">
            <div>
              <dt className="text-[#64748B]">User ID</dt>
              <dd className="font-mono text-[#0F172A]">{detail.id}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Email</dt>
              <dd className="font-medium text-[#0F172A]">{detail.email ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Phone</dt>
              <dd className="font-medium text-[#0F172A]">{detail.phone ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Active sessions</dt>
              <dd className="font-medium text-[#0F172A]">{detail.activeSessionCount}</dd>
            </div>
          </dl>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-2 text-xs font-semibold text-[#0F172A]">
              {ADMIN_COPY.users.applicantProfileSection}
            </h3>
            {detail.applicantProfile ? (
              <dl className="grid gap-2 text-xs md:grid-cols-2">
                <div>
                  <dt className="text-[#64748B]">Full Name</dt>
                  <dd className="font-medium text-[#0F172A]">{detail.applicantProfile.fullName}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Nationality</dt>
                  <dd className="font-medium text-[#0F172A]">
                    {detail.applicantProfile.nationality}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Department / Rank</dt>
                  <dd className="font-medium text-[#0F172A]">
                    {detail.applicantProfile.departmentName ?? '—'} /{' '}
                    {detail.applicantProfile.rankName ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Sea Service Records</dt>
                  <dd className="font-medium text-[#0F172A]">
                    {detail.applicantProfile.seaServiceCount}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-[#64748B]">{ADMIN_COPY.users.noApplicantProfile}</p>
            )}
          </div>
        </div>
      ) : null}
    </Card>
  );
}

export default function AdminUserDetailPage() {
  const params = useParams<{ userId: string }>();
  return (
    <AdminShell activePath="/users">
      {() => <UserDetailContent userId={params.userId} />}
    </AdminShell>
  );
}

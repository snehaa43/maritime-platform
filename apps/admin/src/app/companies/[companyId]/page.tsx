'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AdminCompanyItem } from '@maritime/contracts';
import { AlertBanner, Badge, Card } from '@maritime/ui';
import { AdminShell } from '../../../components/admin-shell';
import { ADMIN_COPY } from '../../../copy/admin';
import { createAdminApiClient, formatApiErrorMessage } from '../../../lib/admin-client';

function CompanyDetailContent({ companyId }: { companyId: string }) {
  const [company, setCompany] = useState<AdminCompanyItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const client = createAdminApiClient();
    client
      .adminGetCompanyDetail(companyId)
      .then((res) => {
        if (!cancelled) setCompany(res.data);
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
  }, [companyId]);

  if (isLoading) {
    return <Card title={ADMIN_COPY.companies.detailTitle}>...</Card>;
  }

  return (
    <Card
      title={ADMIN_COPY.companies.detailTitle}
      actions={
        <Link
          href="/companies"
          className="text-xs font-semibold text-[#0B2545] underline underline-offset-2"
        >
          {ADMIN_COPY.companies.backToListLink}
        </Link>
      }
    >
      {errorMessage ? (
        <AlertBanner tone="error">{errorMessage}</AlertBanner>
      ) : company ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge
              tone={
                company.verificationStatus === 'VERIFIED'
                  ? 'success'
                  : company.verificationStatus === 'REJECTED'
                    ? 'danger'
                    : 'amber'
              }
            >
              {company.verificationStatus}
            </Badge>
            {company.requiresExtraProof ? <Badge tone="danger">Extra Proof Required</Badge> : null}
          </div>
          <dl className="grid gap-3 text-xs md:grid-cols-2">
            <div>
              <dt className="text-[#64748B]">Legal Name</dt>
              <dd className="font-medium text-[#0F172A]">{company.legalName}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Registration Number</dt>
              <dd className="font-mono text-[#0F172A]">{company.registrationNumber}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Website</dt>
              <dd className="font-medium text-[#0F172A]">{company.website}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Business Email</dt>
              <dd className="font-medium text-[#0F172A]">{company.businessEmail}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </Card>
  );
}

export default function AdminCompanyDetailPage() {
  const params = useParams<{ companyId: string }>();
  return (
    <AdminShell activePath="/companies">
      {() => <CompanyDetailContent companyId={params.companyId} />}
    </AdminShell>
  );
}

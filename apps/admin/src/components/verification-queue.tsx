'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AdminVerificationCompany } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, SelectField, TextField } from '@maritime/ui';
import { ADMIN_COPY } from '../copy/admin';
import {
  createAdminApiClient,
  ensureAdminCsrfCookie,
  formatApiErrorMessage,
} from '../lib/admin-client';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'PENDING' },
  { value: 'VERIFIED', label: 'VERIFIED' },
  { value: 'REJECTED', label: 'REJECTED' },
];

export function VerificationQueue() {
  const [status, setStatus] = useState<'PENDING' | 'VERIFIED' | 'REJECTED'>('PENDING');
  const [items, setItems] = useState<AdminVerificationCompany[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadQueue = useCallback(async (targetStatus: string) => {
    setErrorMessage(null);
    try {
      const client = createAdminApiClient();
      const res = await client.adminListVerificationQueue(targetStatus);
      setItems(res.data.items);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const client = createAdminApiClient();
    client
      .adminListVerificationQueue('PENDING')
      .then((res) => {
        if (!cancelled) setItems(res.data.items);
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
  }, []);

  async function handleDecision(companyId: string, decision: 'APPROVE' | 'REJECT'): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await ensureAdminCsrfCookie();
      const client = createAdminApiClient();
      await client.adminDecideCompanyVerification(companyId, {
        decision,
        reason: (reasons[companyId] ?? '').trim(),
      });
      setStatusMessage(ADMIN_COPY.verification.decisionSuccess);
      setIsLoading(true);
      await loadQueue(status);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  return (
    <Card
      title={ADMIN_COPY.verification.pageTitle}
      subtitle={ADMIN_COPY.verification.subtitle}
      actions={
        <SelectField
          name="queueStatus"
          label={ADMIN_COPY.verification.statusFilterLabel}
          value={status}
          onChange={(val) => {
            const next = (val as 'PENDING' | 'VERIFIED' | 'REJECTED') || 'PENDING';
            setStatus(next);
            setIsLoading(true);
            void loadQueue(next);
          }}
          options={STATUS_OPTIONS}
        />
      }
    >
      {errorMessage ? (
        <AlertBanner tone="error" className="mb-4">
          {errorMessage}
        </AlertBanner>
      ) : null}
      {statusMessage ? (
        <AlertBanner tone="success" className="mb-4">
          {statusMessage}
        </AlertBanner>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-[#64748B]">...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#64748B]">{ADMIN_COPY.verification.emptyMessage}</p>
      ) : (
        <ul className="space-y-4">
          {items.map((comp) => (
            <li key={comp.id} className="space-y-3 rounded-xl border border-slate-200 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">{comp.legalName}</h3>
                  <p className="text-[#475569]">
                    {comp.registrationNumber} · {comp.website} · {comp.businessEmail}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge
                    tone={
                      comp.verificationStatus === 'VERIFIED'
                        ? 'success'
                        : comp.verificationStatus === 'REJECTED'
                          ? 'danger'
                          : 'amber'
                    }
                  >
                    {comp.verificationStatus}
                  </Badge>
                  {comp.requiresExtraProof ? (
                    <Badge tone="danger">{ADMIN_COPY.verification.extraProofFlag}</Badge>
                  ) : null}
                </div>
              </div>

              {comp.documents.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {comp.documents.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-[#0B2545] underline underline-offset-2"
                    >
                      {doc.fileName}
                    </a>
                  ))}
                </div>
              ) : null}

              <div className="grid gap-3 pt-1 md:grid-cols-3 md:items-end">
                <TextField
                  name={`reason-${comp.id}`}
                  label={ADMIN_COPY.verification.reasonLabel}
                  placeholder={ADMIN_COPY.verification.reasonPlaceholder}
                  value={reasons[comp.id] ?? ''}
                  onChange={(val) => setReasons((prev) => ({ ...prev, [comp.id]: val }))}
                  className="md:col-span-2"
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="md"
                    onPress={() => {
                      void handleDecision(comp.id, 'APPROVE');
                    }}
                  >
                    {ADMIN_COPY.verification.approveButton}
                  </Button>
                  <Button
                    type="button"
                    size="md"
                    variant="danger"
                    onPress={() => {
                      void handleDecision(comp.id, 'REJECT');
                    }}
                  >
                    {ADMIN_COPY.verification.rejectButton}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

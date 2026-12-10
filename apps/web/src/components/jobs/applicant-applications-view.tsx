'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ApplicantApplicationItem, AuthUser } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
} from '../../lib/auth-client';
import { applicantStatusTone, formatJobSalaryRange } from '../../lib/jobs-helpers';
import { ApplicantHeader } from '../profile/applicant-header';

export function ApplicantApplicationsView() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [items, setItems] = useState<ApplicantApplicationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();
    client
      .getMe()
      .then(async (meRes) => {
        if (!active) return;
        setUser(meRes.data.user);
        if (meRes.data.user.role === 'APPLICANT') {
          const appsRes = await client.listMyApplications();
          if (active) setItems(appsRes.data);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleWithdraw(applicationId: string): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    setWithdrawingId(applicationId);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const updated = await client.withdrawMyApplication(applicationId);
      setItems((prev) => prev.map((row) => (row.id === applicationId ? updated.data : row)));
      setStatusMessage(JOBS_COPY.tracker.withdrawnSuccess);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setWithdrawingId(null);
    }
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader activePath="/applications" />

      <main className="portal-main relative mx-auto max-w-4xl space-y-6 px-6 py-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#133B6A]/20 bg-gradient-to-r from-[#0B2545] via-[#133B6A] to-[#1a4f8a] px-6 py-6 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E28E28]/20 blur-2xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/90">
            Your journey
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {JOBS_COPY.tracker.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-200/90">{JOBS_COPY.tracker.subtitle}</p>
        </div>
        {isLoading ? (
          <Card title={JOBS_COPY.tracker.title}>
            <p className="text-sm text-[#64748B]">Loading applications...</p>
          </Card>
        ) : !user || user.role !== 'APPLICANT' ? (
          <Card title={JOBS_COPY.detail.signInButton}>
            <div className="space-y-3">
              <p className="text-sm text-[#475569]">{JOBS_COPY.detail.signInPrompt}</p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white"
              >
                {JOBS_COPY.detail.signInButton}
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <Card title={JOBS_COPY.tracker.title} subtitle={JOBS_COPY.tracker.subtitle}>
              {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
              {statusMessage ? <AlertBanner tone="success">{statusMessage}</AlertBanner> : null}
            </Card>

            {items.length === 0 ? (
              <Card title={JOBS_COPY.tracker.emptyTitle}>
                <div className="space-y-3">
                  <p className="text-sm text-[#475569]">{JOBS_COPY.tracker.emptyMessage}</p>
                  <Link
                    href="/jobs"
                    className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white"
                  >
                    {JOBS_COPY.tracker.browseCta}
                  </Link>
                </div>
              </Card>
            ) : (
              <div className="space-y-4">
                {items.map((item) => {
                  const canWithdraw =
                    item.applicantStatus !== 'WITHDRAWN' &&
                    item.applicantStatus !== 'HIRED' &&
                    item.applicantStatus !== 'REJECTED';

                  return (
                    <Card
                      key={item.id}
                      title={item.jobTitle}
                      subtitle={`${item.companyName} • ${item.location} • ${item.rankName}`}
                      actions={
                        <Badge tone={applicantStatusTone(item.applicantStatus)}>
                          {item.applicantStatus}
                        </Badge>
                      }
                    >
                      <div className="space-y-3 text-sm text-[#334155]">
                        <p className="text-xs text-[#475569]">
                          {formatJobSalaryRange(item.salaryMinPaise, item.salaryMaxPaise)} • Join:{' '}
                          {item.joinDate} ({item.durationMonths} months)
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          {item.viewedAt ? (
                            <Badge tone="navy">
                              {JOBS_COPY.tracker.viewedPrefix}{' '}
                              {new Date(item.viewedAt).toLocaleString()}
                            </Badge>
                          ) : (
                            <Badge tone="neutral">{JOBS_COPY.tracker.notViewedYet}</Badge>
                          )}
                          {item.withdrawnAt ? (
                            <Badge tone="danger">
                              {JOBS_COPY.tracker.withdrawnPrefix}{' '}
                              {new Date(item.withdrawnAt).toLocaleString()}
                            </Badge>
                          ) : null}
                        </div>

                        {item.attachedDocumentLabels.length > 0 ? (
                          <p className="text-xs text-[#64748B]">
                            {JOBS_COPY.tracker.docsAttachedPrefix}{' '}
                            {item.attachedDocumentLabels.join(', ')}
                          </p>
                        ) : null}

                        <div className="border-t border-slate-200 pt-3">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                            {JOBS_COPY.tracker.timelineHeading}
                          </h4>
                          <ul className="mt-2 space-y-1 text-xs text-[#475569]">
                            {item.statusHistory.map((step) => (
                              <li key={step.id}>
                                <span className="font-semibold text-[#0F172A]">
                                  {step.applicantStatus}
                                </span>{' '}
                                — {new Date(step.createdAt).toLocaleString()}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {canWithdraw ? (
                          <div className="pt-1">
                            <Button
                              variant="danger"
                              isDisabled={withdrawingId === item.id}
                              onPress={() => {
                                void handleWithdraw(item.id);
                              }}
                            >
                              {withdrawingId === item.id
                                ? JOBS_COPY.tracker.withdrawingButton
                                : JOBS_COPY.tracker.withdrawButton}
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

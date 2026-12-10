'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useState } from 'react';
import type { JobItem, RecruiterApplicationItem } from '@maritime/contracts';
import { formatInrFromPaise, RECRUITER_APPLICATION_STAGE_VALUES } from '@maritime/validation';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  SelectField,
  TextAreaField,
  TextField,
} from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
} from '../../lib/auth-client';
import { applicantStatusTone, parseCommaSeparated } from '../../lib/jobs-helpers';
import { MaritimePageBanner } from '../profile/maritime-page-banner';
import { RecruiterHeader } from './recruiter-header';

export function RecruiterPipelineView({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<JobItem | null>(null);
  const [stageFilter, setStageFilter] = useState<string>('');
  const [applications, setApplications] = useState<RecruiterApplicationItem[]>([]);
  const [selectedApp, setSelectedApp] = useState<RecruiterApplicationItem | null>(null);
  const [nextStage, setNextStage] =
    useState<(typeof RECRUITER_APPLICATION_STAGE_VALUES)[number]>('VIEWED');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [historyNote, setHistoryNote] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function loadList(filterStage: string): Promise<void> {
    setErrorMessage(null);
    const client = createBrowserApiClient();
    const res = await client.listCompanyJobApplications(jobId, {
      page: 1,
      limit: 50,
      stage: filterStage || undefined,
    });
    setApplications(res.data.items);
  }

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();
    Promise.all([
      client.getRecruiterJob(jobId),
      client.listCompanyJobApplications(jobId, { page: 1, limit: 50 }),
    ])
      .then(([jobRes, appsRes]) => {
        if (!active) return;
        setJob(jobRes.data);
        setApplications(appsRes.data.items);
      })
      .catch((error: unknown) => {
        if (active) setErrorMessage(formatApiErrorMessage(error));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  async function handleInspectApplicant(applicationId: string): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const client = createBrowserApiClient();
      const detail = await client.getCompanyApplicationDetail(applicationId);
      setSelectedApp(detail.data);
      setNextStage(detail.data.recruiterStage);
      setNotes(detail.data.recruiterNotes ?? '');
      setTagsInput(detail.data.tags.join(', '));
      setHistoryNote('');
      await loadList(stageFilter);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  async function handleSaveStage(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedApp) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const updated = await client.updateCompanyApplicationStage(selectedApp.id, {
        stage: nextStage,
        notes,
        tags: parseCommaSeparated(tagsInput),
        historyNote: historyNote.trim() || undefined,
      });
      setSelectedApp(updated.data);
      setHistoryNote('');
      setStatusMessage(JOBS_COPY.pipeline.updatedSuccess);
      await loadList(stageFilter);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      <RecruiterHeader activePath="/recruiter/jobs" />

      <main className="portal-main relative mx-auto max-w-5xl space-y-6 px-6 py-8">
        <MaritimePageBanner
          size="wide"
          eyebrow="Recruiter workspace"
          title={job ? job.title : 'Applicant Pipeline'}
          subtitle={
            job
              ? `${job.rankName} • ${job.vesselTypeName} • ${job.location}`
              : 'Review applicants, track hiring stages, and inspect unmasked seafarer CVs.'
          }
        />
        <div>
          <Link
            href="/recruiter/jobs"
            className="text-xs font-semibold text-[#0B2545] hover:underline"
          >
            &larr; {JOBS_COPY.pipeline.backToJobs}
          </Link>
        </div>

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
        {statusMessage ? <AlertBanner tone="success">{statusMessage}</AlertBanner> : null}

        <Card
          title={`${JOBS_COPY.pipeline.titlePrefix} ${job ? job.title : '...'}`}
          subtitle={job ? `${job.rankName} • ${job.vesselTypeName} • ${job.location}` : undefined}
          actions={
            <SelectField
              label={JOBS_COPY.pipeline.stageLabel}
              name="stageFilter"
              value={stageFilter}
              onChange={(value) => {
                setStageFilter(value);
                void loadList(value);
              }}
              options={[
                { value: '', label: JOBS_COPY.pipeline.filterAllStages },
                ...RECRUITER_APPLICATION_STAGE_VALUES.map((st) => ({ value: st, label: st })),
              ]}
            />
          }
        >
          {isLoading ? (
            <p className="text-sm text-[#64748B]">Loading applicant pipeline...</p>
          ) : applications.length === 0 ? (
            <p className="text-sm text-[#475569]">{JOBS_COPY.pipeline.emptyMessage}</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">
                        {app.applicant.fullName}
                      </span>
                      <Badge tone="navy">{app.recruiterStage}</Badge>
                      <Badge tone={applicantStatusTone(app.applicantStatus)}>
                        Applicant sees: {app.applicantStatus}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">
                      {app.applicant.rankName ?? 'Cadet / Other'} •{' '}
                      {app.applicant.nationality ?? '—'} • Email:{' '}
                      {app.applicant.contactEmail ?? '—'} • Phone:{' '}
                      {app.applicant.contactPhone ?? '—'}
                    </p>
                    {app.tags.length > 0 ? (
                      <p className="mt-1 text-xs text-[#64748B]">Tags: {app.tags.join(', ')}</p>
                    ) : null}
                  </div>
                  <Button
                    variant="secondary"
                    onPress={() => {
                      void handleInspectApplicant(app.id);
                    }}
                  >
                    {JOBS_COPY.pipeline.inspectButton}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {selectedApp ? (
          <Card
            title={selectedApp.applicant.fullName}
            subtitle={JOBS_COPY.pipeline.unmaskedContactsNote}
            actions={<Badge tone="navy">{selectedApp.recruiterStage}</Badge>}
          >
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 text-xs text-[#334155]">
                <p>
                  <span className="font-semibold text-[#0F172A]">Email:</span>{' '}
                  {selectedApp.applicant.contactEmail ?? '—'}
                </p>
                <p>
                  <span className="font-semibold text-[#0F172A]">Phone:</span>{' '}
                  {selectedApp.applicant.contactPhone ?? '—'}
                </p>
                <p>
                  <span className="font-semibold text-[#0F172A]">Expected Salary:</span>{' '}
                  {selectedApp.applicant.expectedSalaryPaise
                    ? `${formatInrFromPaise(selectedApp.applicant.expectedSalaryPaise)} / monthly`
                    : 'Not specified'}
                </p>
                <p>
                  <span className="font-semibold text-[#0F172A]">Availability:</span>{' '}
                  {selectedApp.applicant.availabilityDate ?? 'Not specified'}
                </p>
                <p>
                  <span className="font-semibold text-[#0F172A]">Selected Documents:</span>{' '}
                  {selectedApp.attachedDocumentLabels.join(', ') || 'None'}
                </p>

                {selectedApp.seaServices.length > 0 ? (
                  <div className="border-t border-slate-200 pt-2">
                    <h4 className="font-semibold text-[#0F172A]">Recent Sea Service</h4>
                    <ul className="mt-1 space-y-1">
                      {selectedApp.seaServices.map((ss, idx) => (
                        <li key={`${ss.vesselName}-${idx}`}>
                          {ss.vesselName} ({ss.vesselTypeName}) — {ss.rankName} at {ss.companyName}{' '}
                          ({ss.fromDate} to {ss.toDate ?? 'Present'})
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <form
                onSubmit={(event) => {
                  void handleSaveStage(event);
                }}
                className="space-y-4"
              >
                <SelectField
                  label={JOBS_COPY.pipeline.stageLabel}
                  name="nextStage"
                  value={nextStage}
                  onChange={(value) =>
                    setNextStage(value as (typeof RECRUITER_APPLICATION_STAGE_VALUES)[number])
                  }
                  options={RECRUITER_APPLICATION_STAGE_VALUES.map((st) => ({
                    value: st,
                    label: st,
                  }))}
                />
                <TextField
                  label={JOBS_COPY.pipeline.tagsLabel}
                  name="tagsInput"
                  placeholder={JOBS_COPY.pipeline.tagsPlaceholder}
                  value={tagsInput}
                  onChange={setTagsInput}
                />
                <TextAreaField
                  label={JOBS_COPY.pipeline.notesLabel}
                  name="notes"
                  rows={3}
                  placeholder={JOBS_COPY.pipeline.notesPlaceholder}
                  value={notes}
                  onChange={setNotes}
                />
                <TextField
                  label={JOBS_COPY.pipeline.historyNoteLabel}
                  name="historyNote"
                  value={historyNote}
                  onChange={setHistoryNote}
                />
                <Button type="submit" isDisabled={isSaving}>
                  {isSaving ? JOBS_COPY.pipeline.savingButton : JOBS_COPY.pipeline.saveStageButton}
                </Button>
              </form>
            </div>
          </Card>
        ) : null}
      </main>
    </div>
  );
}

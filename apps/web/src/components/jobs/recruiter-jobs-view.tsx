'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useState } from 'react';
import type { JobItem, ProfileLookupsEnvelope } from '@maritime/contracts';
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
import {
  formatJobSalaryRange,
  jobStatusTone,
  paiseToRupeesString,
  parseCommaSeparated,
  parseRupeesToPaise,
} from '../../lib/jobs-helpers';
import { RecruiterHeader } from './recruiter-header';

export function RecruiterJobsView() {
  const [lookups, setLookups] = useState<ProfileLookupsEnvelope['data'] | null>(null);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [verifiedBlockedReason, setVerifiedBlockedReason] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [rankId, setRankId] = useState('');
  const [vesselTypeId, setVesselTypeId] = useState('');
  const [location, setLocation] = useState('');
  const [salaryMinRupees, setSalaryMinRupees] = useState('');
  const [salaryMaxRupees, setSalaryMaxRupees] = useState('');
  const [joinDate, setJoinDate] = useState('');
  const [durationMonths, setDurationMonths] = useState('6');
  const [requiredDocsInput, setRequiredDocsInput] = useState('Passport, CDC, COC, STCW COP');
  const [description, setDescription] = useState('');

  async function reloadRecruiterJobs(): Promise<void> {
    const client = createBrowserApiClient();
    const listRes = await client.listRecruiterJobs({ page: 1, limit: 50 });
    setJobs(listRes.data.items);
  }

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();
    Promise.all([
      client.getProfileOptions(),
      client.getVerifiedCompanyStatus().catch((error: unknown) => {
        if (active) {
          setVerifiedBlockedReason(formatApiErrorMessage(error));
        }
        return null;
      }),
    ])
      .then(async ([lookupRes, probeRes]) => {
        if (!active) return;
        setLookups(lookupRes.data);
        if (lookupRes.data.ranks[0]) {
          setRankId(lookupRes.data.ranks[0].id);
        }
        if (lookupRes.data.vesselTypes[0]) {
          setVesselTypeId(lookupRes.data.vesselTypes[0].id);
        }
        if (probeRes) {
          const listRes = await client.listRecruiterJobs({ page: 1, limit: 50 });
          if (active) setJobs(listRes.data.items);
        }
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
  }, []);

  function resetForm(): void {
    setEditingJobId(null);
    setTitle('');
    setLocation('');
    setSalaryMinRupees('');
    setSalaryMaxRupees('');
    setJoinDate('');
    setDurationMonths('6');
    setRequiredDocsInput('Passport, CDC, COC, STCW COP');
    setDescription('');
  }

  function startEditing(job: JobItem): void {
    setEditingJobId(job.id);
    setTitle(job.title);
    setRankId(job.rankId);
    setVesselTypeId(job.vesselTypeId);
    setLocation(job.location);
    setSalaryMinRupees(paiseToRupeesString(job.salaryMinPaise));
    setSalaryMaxRupees(paiseToRupeesString(job.salaryMaxPaise));
    setJoinDate(job.joinDate);
    setDurationMonths(String(job.durationMonths));
    setRequiredDocsInput(job.requiredDocuments.join(', '));
    setDescription(job.description ?? '');
  }

  async function handleSubmitJob(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const minPaise = parseRupeesToPaise(salaryMinRupees);
    const maxPaise = parseRupeesToPaise(salaryMaxRupees);
    if (!minPaise) {
      setErrorMessage('Enter a valid minimum monthly INR salary.');
      return;
    }

    setIsSubmitting(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const payload = {
        title: title.trim(),
        rankId,
        vesselTypeId,
        location: location.trim(),
        salaryMinPaise: minPaise,
        salaryMaxPaise: maxPaise,
        joinDate,
        durationMonths: Number(durationMonths),
        requiredDocuments: parseCommaSeparated(requiredDocsInput),
        description: description.trim() || undefined,
      };

      if (editingJobId) {
        await client.updateRecruiterJob(editingJobId, payload);
        setStatusMessage(JOBS_COPY.recruiterJobs.updatedSuccess);
      } else {
        await client.createRecruiterJob(payload);
        setStatusMessage(JOBS_COPY.recruiterJobs.createdSuccess);
      }

      resetForm();
      await reloadRecruiterJobs();
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleChangeStatus(
    jobId: string,
    status: 'OPEN' | 'PAUSED' | 'CLOSED',
  ): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.changeRecruiterJobStatus(jobId, { status });
      setStatusMessage(JOBS_COPY.recruiterJobs.statusUpdatedSuccess);
      await reloadRecruiterJobs();
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      <RecruiterHeader activePath="/recruiter/jobs" />

      <main className="portal-main relative mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#133B6A]/20 bg-gradient-to-r from-[#0B2545] via-[#133B6A] to-[#1a4f8a] px-6 py-6 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E28E28]/20 blur-2xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/90">
            Recruiter workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {JOBS_COPY.recruiterJobs.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-200/90">
            {JOBS_COPY.recruiterJobs.subtitle}
          </p>
        </div>
        {isLoading ? (
          <Card title={JOBS_COPY.recruiterJobs.title}>
            <p className="text-sm text-[#64748B]">Checking company verification status...</p>
          </Card>
        ) : verifiedBlockedReason ? (
          <Card
            title={JOBS_COPY.recruiterJobs.verificationBlockedTitle}
            subtitle={JOBS_COPY.recruiterJobs.subtitle}
          >
            <div className="space-y-4">
              <AlertBanner tone="info">{verifiedBlockedReason}</AlertBanner>
              <Link
                href="/company"
                className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white"
              >
                {JOBS_COPY.recruiterJobs.goToCompanyLink}
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <Card
              title={
                editingJobId
                  ? JOBS_COPY.recruiterJobs.editJobTitle
                  : JOBS_COPY.recruiterJobs.postJobTitle
              }
              subtitle={JOBS_COPY.recruiterJobs.subtitle}
            >
              {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
              {statusMessage ? <AlertBanner tone="success">{statusMessage}</AlertBanner> : null}

              <form
                onSubmit={(event) => {
                  void handleSubmitJob(event);
                }}
                className="mt-4 grid gap-4 md:grid-cols-2"
              >
                <TextField
                  label={JOBS_COPY.recruiterJobs.jobTitleLabel}
                  name="title"
                  placeholder={JOBS_COPY.recruiterJobs.jobTitlePlaceholder}
                  value={title}
                  onChange={setTitle}
                  isRequired
                />
                <TextField
                  label={JOBS_COPY.recruiterJobs.locationLabel}
                  name="location"
                  placeholder={JOBS_COPY.recruiterJobs.locationPlaceholder}
                  value={location}
                  onChange={setLocation}
                  isRequired
                />
                <SelectField
                  label={JOBS_COPY.recruiterJobs.rankLabel}
                  name="rankId"
                  value={rankId}
                  onChange={setRankId}
                  options={(lookups?.ranks ?? []).map((rank) => ({
                    value: rank.id,
                    label: rank.name,
                  }))}
                  isRequired
                />
                <SelectField
                  label={JOBS_COPY.recruiterJobs.vesselTypeLabel}
                  name="vesselTypeId"
                  value={vesselTypeId}
                  onChange={setVesselTypeId}
                  options={(lookups?.vesselTypes ?? []).map((vt) => ({
                    value: vt.id,
                    label: vt.name,
                  }))}
                  isRequired
                />
                <TextField
                  label={JOBS_COPY.recruiterJobs.salaryMinLabel}
                  name="salaryMinRupees"
                  type="number"
                  placeholder="550000"
                  value={salaryMinRupees}
                  onChange={setSalaryMinRupees}
                  isRequired
                />
                <TextField
                  label={JOBS_COPY.recruiterJobs.salaryMaxLabel}
                  name="salaryMaxRupees"
                  type="number"
                  placeholder="650000"
                  value={salaryMaxRupees}
                  onChange={setSalaryMaxRupees}
                />
                <TextField
                  label={JOBS_COPY.recruiterJobs.joinDateLabel}
                  name="joinDate"
                  type="date"
                  value={joinDate}
                  onChange={setJoinDate}
                  isRequired
                />
                <TextField
                  label={JOBS_COPY.recruiterJobs.durationLabel}
                  name="durationMonths"
                  type="number"
                  value={durationMonths}
                  onChange={setDurationMonths}
                  isRequired
                />
                <div className="md:col-span-2">
                  <TextField
                    label={JOBS_COPY.recruiterJobs.requiredDocsLabel}
                    name="requiredDocsInput"
                    placeholder={JOBS_COPY.recruiterJobs.requiredDocsPlaceholder}
                    value={requiredDocsInput}
                    onChange={setRequiredDocsInput}
                  />
                </div>
                <div className="md:col-span-2">
                  <TextAreaField
                    label={JOBS_COPY.recruiterJobs.descriptionLabel}
                    name="description"
                    rows={3}
                    value={description}
                    onChange={setDescription}
                  />
                </div>
                <div className="flex flex-wrap gap-2 md:col-span-2">
                  <Button type="submit" isDisabled={isSubmitting}>
                    {isSubmitting
                      ? JOBS_COPY.recruiterJobs.savingButton
                      : editingJobId
                        ? JOBS_COPY.recruiterJobs.updateButton
                        : JOBS_COPY.recruiterJobs.createButton}
                  </Button>
                  {editingJobId ? (
                    <Button type="button" variant="secondary" onPress={resetForm}>
                      {JOBS_COPY.recruiterJobs.cancelEditButton}
                    </Button>
                  ) : null}
                </div>
              </form>
            </Card>

            <Card title={JOBS_COPY.recruiterJobs.title}>
              {jobs.length === 0 ? (
                <p className="text-sm text-[#475569]">{JOBS_COPY.recruiterJobs.emptyJobs}</p>
              ) : (
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <div
                      key={job.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold text-[#0F172A]">{job.title}</h3>
                            <Badge tone={jobStatusTone(job.status)}>{job.status}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-[#475569]">
                            {job.rankName} • {job.vesselTypeName} • {job.location} • Join:{' '}
                            {job.joinDate} ({job.durationMonths}m)
                          </p>
                          <p className="mt-1 text-xs font-medium text-[#0F172A]">
                            {formatJobSalaryRange(job.salaryMinPaise, job.salaryMaxPaise)} •{' '}
                            {job.applicationsCount} applications
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/recruiter/jobs/${job.id}/applications`}
                            className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#133B6A]"
                          >
                            {JOBS_COPY.recruiterJobs.viewPipelineLink} ({job.applicationsCount})
                          </Link>
                          <Button variant="secondary" onPress={() => startEditing(job)}>
                            {JOBS_COPY.recruiterJobs.editAction}
                          </Button>
                          {job.status === 'OPEN' ? (
                            <Button
                              variant="secondary"
                              onPress={() => {
                                void handleChangeStatus(job.id, 'PAUSED');
                              }}
                            >
                              {JOBS_COPY.recruiterJobs.pauseAction}
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              onPress={() => {
                                void handleChangeStatus(job.id, 'OPEN');
                              }}
                            >
                              {JOBS_COPY.recruiterJobs.reopenAction}
                            </Button>
                          )}
                          {job.status !== 'CLOSED' ? (
                            <Button
                              variant="danger"
                              onPress={() => {
                                void handleChangeStatus(job.id, 'CLOSED');
                              }}
                            >
                              {JOBS_COPY.recruiterJobs.closeAction}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}

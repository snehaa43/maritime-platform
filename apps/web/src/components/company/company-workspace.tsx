'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react';
import type { AuthUser, CompanyView } from '@maritime/contracts';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  PortalHeader,
  SelectField,
  TextField,
} from '@maritime/ui';
import { COMPANY_COPY } from '../../copy/company';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
} from '../../lib/auth-client';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function CompanyWorkspace() {
  const searchParams = useSearchParams();
  const initialInviteToken = searchParams.get('inviteToken') ?? '';

  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [company, setCompany] = useState<CompanyView | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Onboarding fields
  const [legalName, setLegalName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [website, setWebsite] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [inviteToken, setInviteToken] = useState(initialInviteToken);

  // Upload fields
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Invite recruiter fields
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'RECRUITER' | 'COMPANY_ADMIN'>('RECRUITER');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reloadCompany = useCallback(async () => {
    const client = createBrowserApiClient();
    const res = await client.getMyCompany();
    setCompany(res.data.company);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const client = createBrowserApiClient();
        const me = await client.getMe();
        if (cancelled) return;
        setUser(me.data.user);
        setBusinessEmail(me.data.user.email ?? '');

        if (me.data.user.role === 'RECRUITER' || me.data.user.role === 'COMPANY_ADMIN') {
          const comp = await client.getMyCompany();
          if (!cancelled) setCompany(comp.data.company);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateCompany(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const res = await client.createCompany({
        legalName: legalName.trim(),
        registrationNumber: registrationNumber.trim(),
        website: website.trim(),
        businessEmail: businessEmail.trim(),
      });
      setCompany(res.data.company);
      setStatusMessage(COMPANY_COPY.onboarding.createdSuccess);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAcceptInvite(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const res = await client.acceptRecruiterInvite({ token: inviteToken.trim() });
      setCompany(res.data.company);
      setStatusMessage(COMPANY_COPY.inviteAccept.acceptedSuccess);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
  }

  async function handleUploadDoc(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedFile) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsUploading(true);
    try {
      await ensureCsrfCookie();
      const contentBase64 = await fileToBase64(selectedFile);
      const client = createBrowserApiClient();
      await client.uploadCompanyDocument({
        fileName: selectedFile.name,
        mimeType: selectedFile.type as 'application/pdf' | 'image/jpeg' | 'image/png',
        contentBase64,
      });
      setSelectedFile(null);
      await reloadCompany();
      setStatusMessage(COMPANY_COPY.dashboard.docUploadedSuccess);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleInviteRecruiter(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.inviteRecruiter({
        email: inviteEmail.trim(),
        memberRole: inviteRole,
      });
      setInviteEmail('');
      await reloadCompany();
      setStatusMessage(COMPANY_COPY.dashboard.inviteSentSuccess);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResubmit(): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const res = await client.resubmitCompany();
      setCompany(res.data.company);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  const header = (
    <PortalHeader
      brandTitle={COMPANY_COPY.header.brandTitle}
      brandSubtitle={COMPANY_COPY.header.brandSubtitle}
      nav={
        <>
          <Link
            href="/company"
            className="rounded-full bg-white/15 px-3.5 py-1.5 text-white ring-1 ring-white/20 shadow-sm"
          >
            {COMPANY_COPY.header.companyLink}
          </Link>
          <Link
            href="/recruiter/jobs"
            className="rounded-full px-3.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {COMPANY_COPY.header.jobsLink}
          </Link>
          <Link
            href="/login"
            className="rounded-full px-3.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {COMPANY_COPY.header.accountLink}
          </Link>
        </>
      }
    />
  );

  if (isLoading) {
    return (
      <div className="maritime-page-bg min-h-screen">
        {header}
        <main className="portal-main relative mx-auto max-w-4xl px-6 py-10 text-sm text-[#64748B]">
          Loading...
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="maritime-page-bg min-h-screen">
        {header}
        <main className="portal-main relative mx-auto max-w-xl px-6 py-10">
          <Card title={COMPANY_COPY.authRequired.title}>
            <p className="mb-4 text-sm text-[#475569]">{COMPANY_COPY.authRequired.message}</p>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
            >
              {COMPANY_COPY.authRequired.signInCta}
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  if (user.role !== 'RECRUITER' && user.role !== 'COMPANY_ADMIN') {
    return (
      <div className="maritime-page-bg min-h-screen">
        {header}
        <main className="portal-main relative mx-auto max-w-xl px-6 py-10">
          <Card title={COMPANY_COPY.roleRestricted.title}>
            <p className="mb-4 text-sm text-[#475569]">{COMPANY_COPY.roleRestricted.message}</p>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
            >
              {COMPANY_COPY.roleRestricted.backToAccount}
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      {header}
      <main className="portal-main relative mx-auto max-w-4xl space-y-6 px-6 py-8">
        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
        {statusMessage ? <AlertBanner tone="success">{statusMessage}</AlertBanner> : null}

        {!company ? (
          <div className="space-y-6">
            <Card title={COMPANY_COPY.onboarding.title} subtitle={COMPANY_COPY.onboarding.subtitle}>
              <form
                onSubmit={(event) => {
                  void handleCreateCompany(event);
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <TextField
                    name="legalName"
                    isRequired
                    label={COMPANY_COPY.onboarding.legalNameLabel}
                    placeholder={COMPANY_COPY.onboarding.legalNamePlaceholder}
                    value={legalName}
                    onChange={setLegalName}
                  />
                  <TextField
                    name="registrationNumber"
                    isRequired
                    label={COMPANY_COPY.onboarding.regNumberLabel}
                    placeholder={COMPANY_COPY.onboarding.regNumberPlaceholder}
                    value={registrationNumber}
                    onChange={setRegistrationNumber}
                  />
                  <TextField
                    name="website"
                    isRequired
                    label={COMPANY_COPY.onboarding.websiteLabel}
                    placeholder={COMPANY_COPY.onboarding.websitePlaceholder}
                    value={website}
                    onChange={setWebsite}
                  />
                  <TextField
                    name="businessEmail"
                    type="email"
                    isRequired
                    label={COMPANY_COPY.onboarding.businessEmailLabel}
                    placeholder={COMPANY_COPY.onboarding.businessEmailPlaceholder}
                    value={businessEmail}
                    onChange={setBusinessEmail}
                  />
                </div>
                <Button type="submit" isLoading={isSubmitting}>
                  {isSubmitting
                    ? COMPANY_COPY.onboarding.submittingButton
                    : COMPANY_COPY.onboarding.submitButton}
                </Button>
              </form>
            </Card>

            <Card
              title={COMPANY_COPY.inviteAccept.title}
              subtitle={COMPANY_COPY.inviteAccept.subtitle}
            >
              <form
                onSubmit={(event) => {
                  void handleAcceptInvite(event);
                }}
                className="flex flex-col gap-3 md:flex-row md:items-end"
              >
                <TextField
                  name="inviteToken"
                  isRequired
                  label={COMPANY_COPY.inviteAccept.tokenLabel}
                  value={inviteToken}
                  onChange={setInviteToken}
                  className="flex-1"
                />
                <Button type="submit" variant="secondary" isLoading={isSubmitting}>
                  {COMPANY_COPY.inviteAccept.acceptButton}
                </Button>
              </form>
            </Card>
          </div>
        ) : (
          <div className="space-y-6">
            <Card
              title={company.legalName}
              subtitle={`${company.registrationNumber} · ${company.website} · ${company.businessEmail}`}
              actions={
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
              }
            >
              <div className="space-y-3">
                {company.requiresExtraProof ? (
                  <AlertBanner tone="info">{COMPANY_COPY.dashboard.extraProofBanner}</AlertBanner>
                ) : null}
                {company.verificationStatus === 'PENDING' ? (
                  <AlertBanner tone="info">{COMPANY_COPY.dashboard.pendingBanner}</AlertBanner>
                ) : null}
                {company.verificationStatus === 'VERIFIED' ? (
                  <AlertBanner tone="success">{COMPANY_COPY.dashboard.verifiedBanner}</AlertBanner>
                ) : null}
                {company.verificationStatus === 'REJECTED' ? (
                  <div className="space-y-3">
                    <AlertBanner tone="error">
                      {COMPANY_COPY.dashboard.rejectedBannerPrefix}{' '}
                      {company.rejectionReason ?? 'Please update documentation and resubmit.'}
                    </AlertBanner>
                    {company.myMemberRole === 'COMPANY_ADMIN' ? (
                      <Button
                        type="button"
                        size="md"
                        variant="secondary"
                        onPress={() => {
                          void handleResubmit();
                        }}
                      >
                        {COMPANY_COPY.dashboard.resubmitButton}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </Card>

            <Card title={COMPANY_COPY.dashboard.docsTitle}>
              <form
                onSubmit={(event) => {
                  void handleUploadDoc(event);
                }}
                className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-end"
              >
                <div className="flex-1 space-y-1">
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    {COMPANY_COPY.dashboard.docUploadLabel}
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-[#475569]"
                  />
                </div>
                <Button type="submit" size="md" isDisabled={!selectedFile} isLoading={isUploading}>
                  {isUploading
                    ? COMPANY_COPY.dashboard.uploadingButton
                    : COMPANY_COPY.dashboard.uploadButton}
                </Button>
              </form>

              {company.documents.length === 0 ? (
                <p className="text-xs text-[#64748B]">{COMPANY_COPY.dashboard.noDocsMessage}</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {company.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <span>
                        <strong>{doc.fileName}</strong> · {doc.mimeType} (
                        {Math.ceil(doc.sizeBytes / 1024)} KB)
                      </span>
                      <a
                        href={doc.signedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#0B2545] underline underline-offset-2"
                      >
                        {COMPANY_COPY.dashboard.downloadLink}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card title={COMPANY_COPY.dashboard.membersTitle}>
                <ul className="space-y-2 text-xs">
                  {company.members.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <span>{m.email ?? m.userId}</span>
                      <Badge tone="navy">{m.memberRole}</Badge>
                    </li>
                  ))}
                </ul>
              </Card>

              {company.myMemberRole === 'COMPANY_ADMIN' ? (
                <Card title={COMPANY_COPY.dashboard.invitesTitle}>
                  <form
                    onSubmit={(event) => {
                      void handleInviteRecruiter(event);
                    }}
                    className="space-y-3"
                  >
                    <TextField
                      name="inviteEmail"
                      type="email"
                      isRequired
                      label={COMPANY_COPY.dashboard.inviteEmailLabel}
                      value={inviteEmail}
                      onChange={setInviteEmail}
                    />
                    <SelectField
                      name="inviteRole"
                      label={COMPANY_COPY.dashboard.inviteRoleLabel}
                      value={inviteRole}
                      onChange={(val) =>
                        setInviteRole(val === 'COMPANY_ADMIN' ? 'COMPANY_ADMIN' : 'RECRUITER')
                      }
                      options={[
                        { value: 'RECRUITER', label: 'Recruiter' },
                        { value: 'COMPANY_ADMIN', label: 'Company Admin' },
                      ]}
                    />
                    <Button type="submit" size="md" className="w-full" isLoading={isSubmitting}>
                      {COMPANY_COPY.dashboard.sendInviteButton}
                    </Button>
                  </form>

                  {company.pendingInvites.length > 0 ? (
                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                      <p className="font-semibold text-[#0F172A]">
                        {COMPANY_COPY.dashboard.pendingInvitesTitle}
                      </p>
                      {company.pendingInvites.map((inv) => (
                        <div key={inv.id} className="flex justify-between text-[#475569]">
                          <span>{inv.email}</span>
                          <span>{inv.memberRole}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </Card>
              ) : null}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

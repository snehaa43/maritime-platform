'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { AlertBanner, Button, CheckboxField, SegmentedTabs, TextField } from '@maritime/ui';
import { AUTH_COPY } from '../../copy/auth';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
  savePendingOtpState,
  useBrowserSessionUser,
} from '../../lib/auth-client';
import { createDummySignupValues, getPostAuthRoute } from '../../lib/demo-auth';
import { isDemoAuthEnabled } from '../../lib/env';

type RoleOption = 'APPLICANT' | 'RECRUITER';
type ChannelOption = 'EMAIL' | 'PHONE';

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: RoleOption =
    searchParams.get('role') === 'RECRUITER' ? 'RECRUITER' : 'APPLICANT';

  const [role, setRole] = useState<RoleOption>(initialRole);
  const [channel, setChannel] = useState<ChannelOption>('EMAIL');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptVisibility, setAcceptVisibility] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const showDemoControls = isDemoAuthEnabled();
  const { sessionUser, isCheckingSession } = useBrowserSessionUser();

  function handleFillDummySignup(): void {
    const sample = createDummySignupValues(role);
    setEmail(sample.email);
    setPhone(sample.phone);
    setPassword(sample.password);
    setAcceptTerms(true);
    setAcceptVisibility(true);
    setErrorMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);

    if (!acceptTerms || !acceptVisibility) {
      setErrorMessage(AUTH_COPY.register.consentRequiredError);
      return;
    }

    setIsSubmitting(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const trimmedPassword = password.trim();
      const target = channel === 'EMAIL' ? email.trim() : phone.trim();

      const res = await client.startRegistration({
        channel,
        ...(channel === 'EMAIL' ? { email: target } : { phone: target }),
        role,
        ...(trimmedPassword.length > 0 ? { password: trimmedPassword } : {}),
        acceptTerms,
        acceptRecruiterVisibility: acceptVisibility,
      });

      savePendingOtpState({
        purpose: 'register',
        channel,
        target,
        maskedTarget: res.data.maskedTarget,
        resendCooldownSeconds: res.data.resendCooldownSeconds,
        registerPayload: {
          role,
          ...(trimmedPassword.length > 0 ? { password: trimmedPassword } : {}),
          acceptTerms,
          acceptRecruiterVisibility: acceptVisibility,
        },
      });

      router.push('/verify-otp');
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isCheckingSession && !sessionUser) {
    return <div className="p-6 text-sm text-[#475569]">...</div>;
  }

  if (sessionUser) {
    return (
      <div className="space-y-4 p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#64748B]">
              {AUTH_COPY.landing.signedInTitle}
            </p>
            <h2 className="text-lg font-semibold text-[#0F172A]">
              {AUTH_COPY.register.alreadySignedInTitle}
            </h2>
          </div>
          <span className="rounded-full bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold text-white">
            {sessionUser.role}
          </span>
        </div>
        <p className="text-sm text-[#475569]">
          {AUTH_COPY.register.alreadySignedInNote}{' '}
          <span className="font-semibold text-[#0F172A]">
            ({sessionUser.email ?? sessionUser.phone ?? sessionUser.id})
          </span>
        </p>
        <div className="flex flex-col gap-2.5">
          <Link
            href={getPostAuthRoute(sessionUser.role)}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0B2545] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#133B6A]"
          >
            {sessionUser.role === 'RECRUITER' || sessionUser.role === 'COMPANY_ADMIN'
              ? AUTH_COPY.landing.openRecruiterPortalCta
              : AUTH_COPY.landing.openApplicantPortalCta}
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-4 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
          >
            {AUTH_COPY.landing.manageAccountLink}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SegmentedTabs
        ariaLabel="Registration role"
        options={[
          { value: 'APPLICANT', label: AUTH_COPY.register.seafarerTab },
          { value: 'RECRUITER', label: AUTH_COPY.register.employerTab },
        ]}
        value={role}
        onChange={setRole}
      />

      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-4 p-6"
      >
        <h2 className="text-lg font-semibold text-[#0F172A]">{AUTH_COPY.register.pageTitle}</h2>

        <fieldset className="space-y-1.5">
          <legend className="text-xs font-semibold text-[#0F172A]">
            {AUTH_COPY.register.channelLabel}
          </legend>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="md"
              variant={channel === 'EMAIL' ? 'primary' : 'secondary'}
              onPress={() => setChannel('EMAIL')}
            >
              {AUTH_COPY.register.emailChannel}
            </Button>
            <Button
              type="button"
              size="md"
              variant={channel === 'PHONE' ? 'primary' : 'secondary'}
              onPress={() => setChannel('PHONE')}
            >
              {AUTH_COPY.register.phoneChannel}
            </Button>
          </div>
        </fieldset>

        {channel === 'EMAIL' ? (
          <TextField
            key="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            isRequired
            label={AUTH_COPY.register.emailLabel}
            placeholder={AUTH_COPY.register.emailPlaceholder}
            value={email}
            onChange={setEmail}
          />
        ) : (
          <TextField
            key="register-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            isRequired
            label={AUTH_COPY.register.phoneLabel}
            placeholder={AUTH_COPY.register.phonePlaceholder}
            description={AUTH_COPY.register.phoneHint}
            value={phone}
            onChange={setPhone}
          />
        )}

        <TextField
          name="password"
          type="password"
          autoComplete="new-password"
          label={AUTH_COPY.register.passwordLabel}
          placeholder={AUTH_COPY.register.passwordPlaceholder}
          description={AUTH_COPY.register.passwordHint}
          value={password}
          onChange={setPassword}
        />

        <div className="space-y-2.5 pt-1">
          <CheckboxField isSelected={acceptTerms} onChange={setAcceptTerms}>
            {AUTH_COPY.register.termsLabel}
          </CheckboxField>
          <CheckboxField isSelected={acceptVisibility} onChange={setAcceptVisibility}>
            {AUTH_COPY.register.visibilityLabel}
          </CheckboxField>
        </div>

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

        {showDemoControls ? (
          <div className="space-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold text-[#475569]">
              {AUTH_COPY.demo.registerHeading}
            </p>
            <Button
              type="button"
              size="md"
              variant="secondary"
              className="w-full"
              onPress={handleFillDummySignup}
            >
              {AUTH_COPY.demo.fillSignupButton}
            </Button>
          </div>
        ) : null}

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          {isSubmitting ? AUTH_COPY.register.submittingButton : AUTH_COPY.register.submitButton}
        </Button>

        <p className="text-center text-xs text-[#475569]">
          {AUTH_COPY.register.alreadyHaveAccount}{' '}
          <Link href="/login" className="font-semibold text-[#0B2545] underline underline-offset-2">
            {AUTH_COPY.register.signInLink}
          </Link>
        </p>
      </form>
    </div>
  );
}

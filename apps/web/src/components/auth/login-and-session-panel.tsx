'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import type { ActiveSession, AuthUser } from '@maritime/contracts';
import { AlertBanner, Button, SegmentedTabs, TextField } from '@maritime/ui';
import { AUTH_COPY } from '../../copy/auth';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
  savePendingOtpState,
} from '../../lib/auth-client';
import { DEMO_LOGIN_PRESETS, type DemoPresetAccount } from '../../lib/demo-auth';
import { isDemoAuthEnabled } from '../../lib/env';

type LoginMode = 'EMAIL_OTP' | 'PHONE_OTP' | 'PASSWORD';
type ChannelOption = 'EMAIL' | 'PHONE';

export function LoginAndSessionPanel() {
  const router = useRouter();
  const [loginMode, setLoginMode] = useState<LoginMode>('EMAIL_OTP');
  const [passwordChannel, setPasswordChannel] = useState<ChannelOption>('EMAIL');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Link second identifier state
  const [linkTarget, setLinkTarget] = useState('');
  const [linkCode, setLinkCode] = useState('');
  const [linkOtpSent, setLinkOtpSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const refreshAccountState = useCallback(async () => {
    try {
      const client = createBrowserApiClient();
      const me = await client.getMe();
      setCurrentUser(me.data.user);
      setSessions(me.data.sessions);
    } catch {
      setCurrentUser(null);
      setSessions([]);
    } finally {
      setIsLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const client = createBrowserApiClient();
    client
      .getMe()
      .then((me) => {
        if (!cancelled) {
          setCurrentUser(me.data.user);
          setSessions(me.data.sessions);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCurrentUser(null);
          setSessions([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();

      if (loginMode === 'PASSWORD') {
        const target = passwordChannel === 'EMAIL' ? email.trim() : phone.trim();
        await client.loginWithPassword({
          channel: passwordChannel,
          ...(passwordChannel === 'EMAIL' ? { email: target } : { phone: target }),
          password,
        });
        await refreshAccountState();
        return;
      }

      const channel: ChannelOption = loginMode === 'EMAIL_OTP' ? 'EMAIL' : 'PHONE';
      const target = channel === 'EMAIL' ? email.trim() : phone.trim();
      const res = await client.startLoginOtp({
        channel,
        ...(channel === 'EMAIL' ? { email: target } : { phone: target }),
      });

      savePendingOtpState({
        purpose: 'login',
        channel,
        target,
        maskedTarget: res.data.maskedTarget,
        resendCooldownSeconds: res.data.resendCooldownSeconds,
      });

      router.push('/verify-otp');
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut(sessionId?: string): Promise<void> {
    setErrorMessage(null);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.logout(sessionId);
      await refreshAccountState();
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  async function handleSignOutAll(): Promise<void> {
    setErrorMessage(null);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.logoutAll();
      await refreshAccountState();
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  async function handleStartLink(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!currentUser) return;
    setErrorMessage(null);
    setStatusMessage(null);

    const missingChannel: ChannelOption = currentUser.email ? 'PHONE' : 'EMAIL';
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.startLinkIdentifier({
        channel: missingChannel,
        ...(missingChannel === 'EMAIL'
          ? { email: linkTarget.trim() }
          : { phone: linkTarget.trim() }),
      });
      setLinkOtpSent(true);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  async function handleVerifyLink(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!currentUser) return;
    setErrorMessage(null);
    setStatusMessage(null);

    const missingChannel: ChannelOption = currentUser.email ? 'PHONE' : 'EMAIL';
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.verifyLinkIdentifier({
        channel: missingChannel,
        ...(missingChannel === 'EMAIL'
          ? { email: linkTarget.trim() }
          : { phone: linkTarget.trim() }),
        code: linkCode.trim(),
      });
      setLinkOtpSent(false);
      setLinkTarget('');
      setLinkCode('');
      setStatusMessage(AUTH_COPY.account.linkSuccess);
      await refreshAccountState();
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  async function handleSavePassword(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.setPassword({ password: newPassword });
      setNewPassword('');
      setStatusMessage(AUTH_COPY.account.passwordSaved);
      await refreshAccountState();
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    }
  }

  if (isLoadingSession) {
    return <div className="p-6 text-sm text-[#475569]">...</div>;
  }

  if (currentUser) {
    const missingChannel: ChannelOption | null = !currentUser.email
      ? 'EMAIL'
      : !currentUser.phone
        ? 'PHONE'
        : null;

    return (
      <div className="space-y-5 p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-lg font-semibold text-[#0F172A]">{AUTH_COPY.account.heading}</h2>
          <span className="rounded-full bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold text-white">
            {currentUser.role}
          </span>
        </div>

        <dl className="space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-[#64748B]">{AUTH_COPY.account.emailLabel}</dt>
            <dd className="font-medium text-[#0F172A]">
              {currentUser.email ?? AUTH_COPY.account.notLinked}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#64748B]">{AUTH_COPY.account.phoneLabel}</dt>
            <dd className="font-medium text-[#0F172A]">
              {currentUser.phone ?? AUTH_COPY.account.notLinked}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#64748B]">{AUTH_COPY.account.passwordLabel}</dt>
            <dd className="font-medium text-[#0F172A]">
              {currentUser.hasPassword
                ? AUTH_COPY.account.passwordSet
                : AUTH_COPY.account.passwordNotSet}
            </dd>
          </div>
        </dl>

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
        {statusMessage ? <AlertBanner tone="success">{statusMessage}</AlertBanner> : null}

        {currentUser.role === 'APPLICANT' ? (
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/profile"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#133B6A]"
            >
              {AUTH_COPY.account.editProfileLink}
            </Link>
            <Link
              href="/profile/summary"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              {AUTH_COPY.account.viewSummaryLink}
            </Link>
            <Link
              href="/jobs"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              {AUTH_COPY.account.browseJobsLink}
            </Link>
            <Link
              href="/applications"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              {AUTH_COPY.account.myApplicationsLink}
            </Link>
          </div>
        ) : null}

        {currentUser.role === 'RECRUITER' || currentUser.role === 'COMPANY_ADMIN' ? (
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/company"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#133B6A]"
            >
              {AUTH_COPY.account.manageCompanyLink}
            </Link>
            <Link
              href="/recruiter/jobs"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              {AUTH_COPY.account.recruiterJobsLink}
            </Link>
          </div>
        ) : null}

        {missingChannel ? (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <h3 className="text-xs font-semibold text-[#0F172A]">
              {AUTH_COPY.account.linkSectionTitle}
            </h3>
            {!linkOtpSent ? (
              <form
                onSubmit={(event) => {
                  void handleStartLink(event);
                }}
                className="space-y-2"
              >
                <TextField
                  name="linkTarget"
                  type={missingChannel === 'EMAIL' ? 'email' : 'tel'}
                  isRequired
                  label={
                    missingChannel === 'EMAIL'
                      ? AUTH_COPY.login.emailLabel
                      : AUTH_COPY.login.phoneLabel
                  }
                  placeholder={
                    missingChannel === 'EMAIL'
                      ? AUTH_COPY.login.emailPlaceholder
                      : AUTH_COPY.login.phonePlaceholder
                  }
                  value={linkTarget}
                  onChange={setLinkTarget}
                />
                <Button type="submit" size="md" className="w-full">
                  {AUTH_COPY.account.linkSendButton}
                </Button>
              </form>
            ) : (
              <form
                onSubmit={(event) => {
                  void handleVerifyLink(event);
                }}
                className="space-y-2"
              >
                <TextField
                  name="linkCode"
                  inputMode="numeric"
                  maxLength={6}
                  isRequired
                  label={AUTH_COPY.verifyOtp.codeLabel}
                  placeholder={AUTH_COPY.verifyOtp.codePlaceholder}
                  value={linkCode}
                  onChange={setLinkCode}
                />
                <Button type="submit" size="md" className="w-full">
                  {AUTH_COPY.account.linkVerifyButton}
                </Button>
              </form>
            )}
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            void handleSavePassword(event);
          }}
          className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
        >
          <h3 className="text-xs font-semibold text-[#0F172A]">
            {AUTH_COPY.account.passwordSectionTitle}
          </h3>
          <TextField
            name="newPassword"
            type="password"
            isRequired
            label={AUTH_COPY.login.passwordLabel}
            description={AUTH_COPY.register.passwordHint}
            value={newPassword}
            onChange={setNewPassword}
          />
          <Button type="submit" size="md" variant="secondary" className="w-full">
            {AUTH_COPY.account.passwordSaveButton}
          </Button>
        </form>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#0F172A]">
            {AUTH_COPY.account.sessionsTitle} ({sessions.length})
          </h3>
          <ul className="space-y-1.5 text-xs">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2"
              >
                <span className="truncate text-[#475569]">{session.deviceId.slice(0, 14)}</span>
                <Button
                  type="button"
                  size="md"
                  variant="ghost"
                  onPress={() => {
                    void handleSignOut(session.id);
                  }}
                >
                  {AUTH_COPY.account.revokeDeviceButton}
                </Button>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onPress={() => {
              void handleSignOut();
            }}
          >
            {AUTH_COPY.account.signOutButton}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            onPress={() => {
              void handleSignOutAll();
            }}
          >
            {AUTH_COPY.account.signOutAllButton}
          </Button>
        </div>
      </div>
    );
  }

  const activeChannel: ChannelOption =
    loginMode === 'EMAIL_OTP' ? 'EMAIL' : loginMode === 'PHONE_OTP' ? 'PHONE' : passwordChannel;
  const showDemoControls = isDemoAuthEnabled();

  function handleApplyDemoPreset(presetId: DemoPresetAccount['id']): void {
    const preset = DEMO_LOGIN_PRESETS[presetId];
    setErrorMessage(null);
    setEmail(preset.email);
    setPhone(preset.phone ?? '');

    if (preset.password && loginMode === 'PASSWORD') {
      setPassword(preset.password);
      return;
    }

    if (!preset.password && loginMode === 'PASSWORD') {
      setLoginMode('EMAIL_OTP');
      setPassword('');
      return;
    }

    if (preset.password && !preset.phone && loginMode === 'PHONE_OTP') {
      setLoginMode('EMAIL_OTP');
      return;
    }

    if (preset.password && loginMode === 'EMAIL_OTP') {
      setPassword(preset.password);
    }
  }

  return (
    <div>
      <SegmentedTabs
        ariaLabel="Sign in method"
        options={[
          { value: 'EMAIL_OTP', label: AUTH_COPY.login.emailOtpTab },
          { value: 'PHONE_OTP', label: AUTH_COPY.login.phoneOtpTab },
          { value: 'PASSWORD', label: AUTH_COPY.login.passwordTab },
        ]}
        value={loginMode}
        onChange={setLoginMode}
      />

      <form
        onSubmit={(event) => {
          void handleLoginSubmit(event);
        }}
        className="space-y-4 p-6"
      >
        <h2 className="text-lg font-semibold text-[#0F172A]">{AUTH_COPY.login.pageTitle}</h2>

        {loginMode === 'PASSWORD' ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="md"
              variant={passwordChannel === 'EMAIL' ? 'primary' : 'secondary'}
              onPress={() => setPasswordChannel('EMAIL')}
            >
              {AUTH_COPY.login.passwordEmailChannel}
            </Button>
            <Button
              type="button"
              size="md"
              variant={passwordChannel === 'PHONE' ? 'primary' : 'secondary'}
              onPress={() => setPasswordChannel('PHONE')}
            >
              {AUTH_COPY.login.passwordPhoneChannel}
            </Button>
          </div>
        ) : null}

        {activeChannel === 'EMAIL' ? (
          <TextField
            key="login-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            isRequired
            label={AUTH_COPY.login.emailLabel}
            placeholder={AUTH_COPY.login.emailPlaceholder}
            value={email}
            onChange={setEmail}
          />
        ) : (
          <TextField
            key="login-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            isRequired
            label={AUTH_COPY.login.phoneLabel}
            placeholder={AUTH_COPY.login.phonePlaceholder}
            description={AUTH_COPY.register.phoneHint}
            value={phone}
            onChange={setPhone}
          />
        )}

        {loginMode === 'PASSWORD' ? (
          <TextField
            name="password"
            type="password"
            autoComplete="current-password"
            isRequired
            label={AUTH_COPY.login.passwordLabel}
            placeholder={AUTH_COPY.login.passwordPlaceholder}
            value={password}
            onChange={setPassword}
          />
        ) : null}

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

        {showDemoControls ? (
          <div className="space-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold text-[#475569]">
              {AUTH_COPY.demo.loginHeading}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <Button
                type="button"
                size="md"
                variant="secondary"
                onPress={() => handleApplyDemoPreset('seafarer')}
              >
                {AUTH_COPY.demo.fillSeafarerButton}
              </Button>
              <Button
                type="button"
                size="md"
                variant="secondary"
                onPress={() => handleApplyDemoPreset('recruiter')}
              >
                {AUTH_COPY.demo.fillRecruiterButton}
              </Button>
              <Button
                type="button"
                size="md"
                variant="secondary"
                onPress={() => handleApplyDemoPreset('seafarer_otp')}
              >
                {AUTH_COPY.demo.fillOtpSeafarerButton}
              </Button>
            </div>
            <p className="text-[11px] text-[#64748B]">{AUTH_COPY.demo.otpHint}</p>
          </div>
        ) : null}

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          {loginMode === 'PASSWORD'
            ? isSubmitting
              ? AUTH_COPY.login.signingInButton
              : AUTH_COPY.login.passwordSignInButton
            : isSubmitting
              ? AUTH_COPY.login.sendingOtpButton
              : AUTH_COPY.login.sendOtpButton}
        </Button>

        <p className="text-center text-xs text-[#475569]">
          {AUTH_COPY.login.noAccountPrompt}{' '}
          <Link
            href="/register"
            className="font-semibold text-[#0B2545] underline underline-offset-2"
          >
            {AUTH_COPY.login.registerLink}
          </Link>
        </p>

        <p className="border-t border-slate-100 pt-3 text-center text-[11px] text-[#64748B]">
          {AUTH_COPY.login.recoveryNote}
        </p>
      </form>
    </div>
  );
}

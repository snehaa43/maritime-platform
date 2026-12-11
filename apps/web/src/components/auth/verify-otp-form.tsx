'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState, useSyncExternalStore } from 'react';
import { AlertBanner, Button, TextField } from '@maritime/ui';
import { AUTH_COPY } from '../../copy/auth';
import {
  type PendingOtpState,
  clearPendingOtpState,
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
  loadPendingOtpState,
  notifyBrowserSessionChanged,
  savePendingOtpState,
} from '../../lib/auth-client';
import { DEMO_DEV_OTP_CODE, getPostAuthRoute } from '../../lib/demo-auth';
import { isDemoAuthEnabled } from '../../lib/env';

const emptySubscribe = () => () => {};

export function VerifyOtpForm() {
  const router = useRouter();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const showDemoControls = isDemoAuthEnabled();
  const [overridePending, setOverridePending] = useState<PendingOtpState | null | undefined>(
    undefined,
  );
  const pending =
    overridePending !== undefined ? overridePending : isHydrated ? loadPendingOtpState() : null;
  const [code, setCode] = useState(() => (showDemoControls ? DEMO_DEV_OTP_CODE : ''));
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const cooldown = secondsLeft ?? pending?.resendCooldownSeconds ?? 0;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const current = prev ?? pending?.resendCooldownSeconds ?? 0;
        return current <= 1 ? 0 : current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown, pending?.resendCooldownSeconds]);

  if (!isHydrated) {
    return <div className="p-6 text-sm text-[#475569]">...</div>;
  }

  if (!pending) {
    return (
      <div className="space-y-4 p-6">
        <h2 className="text-lg font-semibold text-[#0F172A]">{AUTH_COPY.verifyOtp.pageTitle}</h2>
        <AlertBanner tone="info">{AUTH_COPY.verifyOtp.missingSessionMessage}</AlertBanner>
        <div className="flex gap-3 text-xs font-semibold">
          <Link href="/register" className="text-[#0B2545] underline underline-offset-2">
            {AUTH_COPY.verifyOtp.backToRegister}
          </Link>
          <Link href="/login" className="text-[#0B2545] underline underline-offset-2">
            {AUTH_COPY.verifyOtp.backToLogin}
          </Link>
        </div>
      </div>
    );
  }

  const currentPending = pending;

  async function handleVerify(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const identifierPayload =
        currentPending.channel === 'EMAIL'
          ? { email: currentPending.target }
          : { phone: currentPending.target };

      const sessionRes =
        currentPending.purpose === 'register'
          ? await client.verifyRegistration({
              channel: currentPending.channel,
              ...identifierPayload,
              code: code.trim(),
            })
          : await client.verifyLoginOtp({
              channel: currentPending.channel,
              ...identifierPayload,
              code: code.trim(),
            });

      clearPendingOtpState();
      notifyBrowserSessionChanged(sessionRes.data.user);
      router.push(getPostAuthRoute(sessionRes.data.user.role, currentPending.purpose));
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend(): Promise<void> {
    setErrorMessage(null);
    setInfoMessage(null);
    setIsResending(true);

    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const identifierPayload =
        currentPending.channel === 'EMAIL'
          ? { email: currentPending.target }
          : { phone: currentPending.target };

      const res =
        currentPending.purpose === 'register' && currentPending.registerPayload
          ? await client.startRegistration({
              channel: currentPending.channel,
              ...identifierPayload,
              role: currentPending.registerPayload.role,
              acceptTerms: currentPending.registerPayload.acceptTerms,
              acceptRecruiterVisibility: currentPending.registerPayload.acceptRecruiterVisibility,
            })
          : await client.startLoginOtp({
              channel: currentPending.channel,
              ...identifierPayload,
            });

      const updated: PendingOtpState = {
        ...currentPending,
        maskedTarget: res.data.maskedTarget,
        resendCooldownSeconds: res.data.resendCooldownSeconds,
      };
      savePendingOtpState(updated);
      setOverridePending(updated);
      setSecondsLeft(res.data.resendCooldownSeconds);
      setInfoMessage(AUTH_COPY.verifyOtp.resendSuccess);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void handleVerify(event);
      }}
      className="space-y-4 p-6"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-[#0F172A]">{AUTH_COPY.verifyOtp.pageTitle}</h2>
        <p className="text-xs text-[#475569]">
          {AUTH_COPY.verifyOtp.subtitlePrefix}{' '}
          <strong className="text-[#0F172A]">{currentPending.maskedTarget}</strong>
        </p>
      </div>

      <TextField
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        isRequired
        label={AUTH_COPY.verifyOtp.codeLabel}
        placeholder={AUTH_COPY.verifyOtp.codePlaceholder}
        description={AUTH_COPY.verifyOtp.codeHint}
        value={code}
        onChange={setCode}
      />

      {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
      {infoMessage ? <AlertBanner tone="success">{infoMessage}</AlertBanner> : null}

      {showDemoControls ? (
        <div className="space-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
          <p className="text-[11px] font-semibold text-[#475569]">
            Demo OTP for <span className="text-[#0F172A]">{currentPending.target}</span>:{' '}
            <span className="text-[#0F172A]">{DEMO_DEV_OTP_CODE}</span>
          </p>
          <p className="text-[11px] text-[#475569]">{AUTH_COPY.demo.otpHint}</p>
          <Button
            type="button"
            size="md"
            variant="secondary"
            className="w-full"
            onPress={() => setCode(DEMO_DEV_OTP_CODE)}
          >
            {AUTH_COPY.demo.fillCodeButton}
          </Button>
        </div>
      ) : null}

      <Button type="submit" className="w-full" isLoading={isSubmitting}>
        {isSubmitting ? AUTH_COPY.verifyOtp.verifyingButton : AUTH_COPY.verifyOtp.verifyButton}
      </Button>

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        isDisabled={cooldown > 0 || isResending}
        isLoading={isResending}
        onPress={() => {
          void handleResend();
        }}
      >
        {cooldown > 0
          ? `${AUTH_COPY.verifyOtp.resendCountdownPrefix} ${cooldown}${AUTH_COPY.verifyOtp.resendCountdownSuffix}`
          : AUTH_COPY.verifyOtp.resendButton}
      </Button>

      <div className="text-center text-xs">
        <Link
          href={currentPending.purpose === 'register' ? '/register' : '/login'}
          className="font-semibold text-[#0B2545] underline underline-offset-2"
        >
          {currentPending.purpose === 'register'
            ? AUTH_COPY.verifyOtp.backToRegister
            : AUTH_COPY.verifyOtp.backToLogin}
        </Link>
      </div>
    </form>
  );
}

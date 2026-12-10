'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { AlertBanner, Badge, Button, Card, PortalHeader, TextField } from '@maritime/ui';
import { ADMIN_COPY } from '../copy/admin';
import {
  createAdminApiClient,
  ensureAdminCsrfCookie,
  extractTotpSecretFromUri,
  formatApiErrorMessage,
} from '../lib/admin-client';

type LoginStep = 'CREDENTIALS' | 'OTP' | 'MFA' | 'RECOVERY_CODES';

export function AdminLoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>('CREDENTIALS');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [useRecovery, setUseRecovery] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleStart(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await ensureAdminCsrfCookie();
      const client = createAdminApiClient();
      await client.adminStartLogin({ email: email.trim(), password });
      setStep('OTP');
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await ensureAdminCsrfCookie();
      const client = createAdminApiClient();
      const res = await client.adminVerifyLoginOtp({
        email: email.trim(),
        code: otpCode.trim(),
      });
      setChallengeToken(res.data.challengeToken);
      setOtpauthUri(res.data.otpauthUri);
      setStep('MFA');
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyMfa(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await ensureAdminCsrfCookie();
      const client = createAdminApiClient();
      const res = await client.adminVerifyMfa({
        challengeToken,
        ...(useRecovery ? { recoveryCode: mfaCode.trim() } : { totpCode: mfaCode.trim() }),
      });

      if (res.data.recoveryCodes && res.data.recoveryCodes.length > 0) {
        setRecoveryCodes(res.data.recoveryCodes);
        setStep('RECOVERY_CODES');
        return;
      }

      router.push('/');
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  const manualSecret = otpauthUri ? extractTotpSecretFromUri(otpauthUri) : null;

  return (
    <div className="min-h-screen bg-[#071A33]">
      <PortalHeader
        brandTitle={ADMIN_COPY.portal.brandTitle}
        brandSubtitle={ADMIN_COPY.portal.brandSubtitle}
      />

      <main className="mx-auto max-w-md px-6 py-12">
        <Card title={ADMIN_COPY.login.pageTitle} subtitle={ADMIN_COPY.login.subtitle}>
          {step === 'CREDENTIALS' ? (
            <form
              onSubmit={(event) => {
                void handleStart(event);
              }}
              className="space-y-4"
            >
              <Badge tone="navy">{ADMIN_COPY.login.step1Title}</Badge>
              <TextField
                name="email"
                type="email"
                autoComplete="email"
                isRequired
                label={ADMIN_COPY.login.emailLabel}
                value={email}
                onChange={setEmail}
              />
              <TextField
                name="password"
                type="password"
                autoComplete="current-password"
                isRequired
                label={ADMIN_COPY.login.passwordLabel}
                value={password}
                onChange={setPassword}
              />
              {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                {ADMIN_COPY.login.startButton}
              </Button>
            </form>
          ) : null}

          {step === 'OTP' ? (
            <form
              onSubmit={(event) => {
                void handleVerifyOtp(event);
              }}
              className="space-y-4"
            >
              <Badge tone="navy">{ADMIN_COPY.login.step2Title}</Badge>
              <TextField
                name="otpCode"
                inputMode="numeric"
                maxLength={6}
                isRequired
                label={ADMIN_COPY.login.otpLabel}
                value={otpCode}
                onChange={setOtpCode}
              />
              {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                {ADMIN_COPY.login.verifyOtpButton}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onPress={() => {
                  setStep('CREDENTIALS');
                  setErrorMessage(null);
                }}
              >
                {ADMIN_COPY.login.backToStep1}
              </Button>
            </form>
          ) : null}

          {step === 'MFA' ? (
            <form
              onSubmit={(event) => {
                void handleVerifyMfa(event);
              }}
              className="space-y-4"
            >
              <Badge tone="navy">{ADMIN_COPY.login.step3Title}</Badge>

              {otpauthUri ? (
                <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="font-semibold">{ADMIN_COPY.login.totpSetupNotice}</p>
                  {manualSecret ? (
                    <p className="font-mono text-xs break-all">Secret: {manualSecret}</p>
                  ) : null}
                  <p className="font-mono text-[11px] break-all">{otpauthUri}</p>
                </div>
              ) : null}

              <TextField
                name="mfaCode"
                isRequired
                label={useRecovery ? ADMIN_COPY.login.recoveryLabel : ADMIN_COPY.login.totpLabel}
                value={mfaCode}
                onChange={setMfaCode}
              />

              {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                {ADMIN_COPY.login.verifyMfaButton}
              </Button>

              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onPress={() => {
                  setUseRecovery((prev) => !prev);
                  setMfaCode('');
                  setErrorMessage(null);
                }}
              >
                {useRecovery
                  ? ADMIN_COPY.login.recoveryToggleToTotp
                  : ADMIN_COPY.login.recoveryToggleToRecovery}
              </Button>
            </form>
          ) : null}

          {step === 'RECOVERY_CODES' && recoveryCodes ? (
            <div className="space-y-4">
              <AlertBanner tone="success">{ADMIN_COPY.login.recoveryCodesTitle}</AlertBanner>
              <p className="text-xs text-[#475569]">{ADMIN_COPY.login.recoveryCodesNote}</p>
              <ul className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs">
                {recoveryCodes.map((code) => (
                  <li key={code}>{code}</li>
                ))}
              </ul>
              <Button type="button" className="w-full" onPress={() => router.push('/')}>
                {ADMIN_COPY.login.continueToPortalButton}
              </Button>
            </div>
          ) : null}
        </Card>
      </main>
    </div>
  );
}

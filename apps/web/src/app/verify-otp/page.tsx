import { MaritimeAuthShell } from '@maritime/ui';
import { VerifyOtpForm } from '../../components/auth/verify-otp-form';
import { AUTH_COPY } from '../../copy/auth';

export default function VerifyOtpPage() {
  return (
    <MaritimeAuthShell
      badgeText={AUTH_COPY.hero.badge}
      headlinePrimary={AUTH_COPY.hero.headlinePrimary}
      headlineAccent={AUTH_COPY.hero.headlineAccent}
      subtitle={AUTH_COPY.hero.subtitle}
      stats={AUTH_COPY.hero.stats}
      backgroundImageUrl="/images/hero-maritime-bg.jpg"
    >
      <VerifyOtpForm />
    </MaritimeAuthShell>
  );
}

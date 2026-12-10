import { Suspense } from 'react';
import { MaritimeAuthShell } from '@maritime/ui';
import { RegisterForm } from '../../components/auth/register-form';
import { AUTH_COPY } from '../../copy/auth';

export default function RegisterPage() {
  return (
    <MaritimeAuthShell
      badgeText={AUTH_COPY.hero.badge}
      headlinePrimary={AUTH_COPY.hero.headlinePrimary}
      headlineAccent={AUTH_COPY.hero.headlineAccent}
      subtitle={AUTH_COPY.hero.subtitle}
      stats={AUTH_COPY.hero.stats}
      backgroundImageUrl="/images/hero-maritime-bg.jpg"
    >
      <Suspense fallback={<div className="p-6 text-sm text-[#475569]">...</div>}>
        <RegisterForm />
      </Suspense>
    </MaritimeAuthShell>
  );
}

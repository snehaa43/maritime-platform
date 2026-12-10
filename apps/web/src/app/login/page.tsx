import { MaritimeAuthShell } from '@maritime/ui';
import { LoginAndSessionPanel } from '../../components/auth/login-and-session-panel';
import { AUTH_COPY } from '../../copy/auth';

export default function LoginPage() {
  return (
    <MaritimeAuthShell
      badgeText={AUTH_COPY.hero.badge}
      headlinePrimary={AUTH_COPY.hero.headlinePrimary}
      headlineAccent={AUTH_COPY.hero.headlineAccent}
      subtitle={AUTH_COPY.hero.subtitle}
      stats={AUTH_COPY.hero.stats}
      backgroundImageUrl="/images/hero-maritime-bg.jpg"
    >
      <LoginAndSessionPanel />
    </MaritimeAuthShell>
  );
}

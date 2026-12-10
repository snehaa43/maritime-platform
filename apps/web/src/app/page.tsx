import { createApiClient } from '@maritime/contracts';
import { MaritimeAuthShell } from '@maritime/ui';
import { LandingCard } from '../components/auth/landing-card';
import { LandingHeader } from '../components/auth/landing-header';
import { AUTH_COPY } from '../copy/auth';
import { getWebEnv } from '../lib/env';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const env = getWebEnv();
  const apiClient = createApiClient({ baseUrl: env.NEXT_PUBLIC_API_URL });

  let apiHealth = 'unreachable';
  try {
    const health = await apiClient.getHealth();
    apiHealth = `${health.data.status} (db: ${health.data.database})`;
  } catch {
    apiHealth = 'unreachable';
  }

  return (
    <MaritimeAuthShell
      badgeText={AUTH_COPY.hero.badge}
      headlinePrimary={AUTH_COPY.hero.headlinePrimary}
      headlineAccent={AUTH_COPY.hero.headlineAccent}
      subtitle={AUTH_COPY.hero.subtitle}
      stats={AUTH_COPY.hero.stats}
      topBar={<LandingHeader />}
    >
      <LandingCard apiHealthLabel={apiHealth} />
    </MaritimeAuthShell>
  );
}

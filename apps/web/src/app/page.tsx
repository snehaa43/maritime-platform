import { createApiClient } from '@maritime/contracts';
import { MaritimeAuthShell } from '@maritime/ui';
import { type FeaturedJobPreview, LandingCard } from '../components/auth/landing-card';
import { LandingHeader } from '../components/auth/landing-header';
import { AUTH_COPY } from '../copy/auth';
import { getWebEnv } from '../lib/env';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const env = getWebEnv();
  const apiClient = createApiClient({ baseUrl: env.NEXT_PUBLIC_API_URL });

  const [healthRes, jobsRes] = await Promise.allSettled([
    apiClient.getHealth(),
    apiClient.searchJobs({ page: 1, limit: 3 }),
  ]);

  const apiHealth =
    healthRes.status === 'fulfilled'
      ? `${healthRes.value.data.status} (db: ${healthRes.value.data.database})`
      : 'unreachable';

  const featuredJobs: FeaturedJobPreview[] =
    jobsRes.status === 'fulfilled'
      ? jobsRes.value.data.items.map((job) => ({
          id: job.id,
          title: job.title,
          companyName: job.companyName,
          rankName: job.rankName,
          location: job.location,
        }))
      : [];

  return (
    <MaritimeAuthShell
      badgeText={AUTH_COPY.hero.badge}
      headlinePrimary={AUTH_COPY.hero.headlinePrimary}
      headlineAccent={AUTH_COPY.hero.headlineAccent}
      subtitle={AUTH_COPY.hero.subtitle}
      backgroundImageUrl="/images/hero-maritime-bg.jpg"
      topBar={<LandingHeader />}
    >
      <LandingCard apiHealthLabel={apiHealth} featuredJobs={featuredJobs} />
    </MaritimeAuthShell>
  );
}

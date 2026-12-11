import { createApiClient } from '@maritime/contracts';
import { type FeaturedJobPreview, LandingCard } from '../components/auth/landing-card';
import { LandingHeroShell } from '../components/auth/landing-shell';
import { getWebEnv } from '../lib/env';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const env = getWebEnv();
  const apiClient = createApiClient({ baseUrl: env.NEXT_PUBLIC_API_URL });

  let featuredJobs: FeaturedJobPreview[] = [];
  try {
    const jobsRes = await apiClient.searchJobs({ page: 1, limit: 3 });
    featuredJobs = jobsRes.data.items.map((job) => ({
      id: job.id,
      title: job.title,
      companyName: job.companyName,
      rankName: job.rankName,
      location: job.location,
    }));
  } catch {
    featuredJobs = [];
  }

  return (
    <LandingHeroShell activePath="/">
      <LandingCard featuredJobs={featuredJobs} />
    </LandingHeroShell>
  );
}

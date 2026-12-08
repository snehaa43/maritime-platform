import { createApiClient } from '@maritime/contracts';
import { UI_PACKAGE_METADATA } from '@maritime/ui';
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
    <main>
      <h1>{env.NEXT_PUBLIC_APP_NAME}</h1>
      <p>Phase 0 non-UI foundation scaffold. Awaiting design files and assets.</p>
      <dl>
        <dt>Portal</dt>
        <dd>Applicant &amp; Recruiter Web</dd>
        <dt>API Health</dt>
        <dd>{apiHealth}</dd>
        <dt>UI Package</dt>
        <dd>
          {UI_PACKAGE_METADATA.packageName} ({UI_PACKAGE_METADATA.designStatus})
        </dd>
      </dl>
    </main>
  );
}

import { UI_PACKAGE_METADATA } from '@maritime/ui';
import AdminHomePage from '../src/app/page';

describe('Admin HomePage (smoke)', () => {
  it('renders the Phase 0 structural scaffold when API is offline', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('offline')) as typeof fetch;

    try {
      const element = await AdminHomePage();
      expect(element).toBeTruthy();
      expect(UI_PACKAGE_METADATA.packageName).toBe('@maritime/ui');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

import { UI_PACKAGE_METADATA } from '@maritime/ui';
import AdminHomePage from '../src/app/page';

describe('Admin HomePage (smoke)', () => {
  it('returns the Phase 3 admin overview element', () => {
    const element = AdminHomePage();
    expect(element).toBeTruthy();
    expect(UI_PACKAGE_METADATA.packageName).toBe('@maritime/ui');
  });
});

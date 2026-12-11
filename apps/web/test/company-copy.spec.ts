import { COMPANY_COPY } from '../src/copy/company';

describe('Phase 4 company UI copy', () => {
  it('keeps onboarding, verification, and invite strings externalized in English copy file', () => {
    expect(COMPANY_COPY.onboarding.title).toBe('Onboard Your Company');
    expect(COMPANY_COPY.dashboard.pendingBanner).toContain('manual review');
    expect(COMPANY_COPY.dashboard.extraProofBanner).toContain('free or non-corporate');
    expect(COMPANY_COPY.dashboard.docUploadLabel).toContain('10 MB');
    expect(COMPANY_COPY.employersSidebar.heading).toBe('Successfully Employed');
    expect(COMPANY_COPY.employersSidebar.placements).toHaveLength(3);
  });
});

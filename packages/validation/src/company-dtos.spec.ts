import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  CreateCompanyDto,
  UploadCompanyDocDto,
  VerifyCompanyDecisionDto,
  evaluateCompanyEmailDomain,
} from './company-dtos';

function validateDto<T extends object>(cls: new () => T, payload: Record<string, unknown>) {
  return validateSync(plainToInstance(cls, payload), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

describe('Phase 4 Company DTOs and Domain Rules', () => {
  it('matches matching corporate domains cleanly without extra proof', () => {
    const res = evaluateCompanyEmailDomain(
      'https://www.pacificshipping.com',
      'crewing@pacificshipping.com',
    );
    expect(res.domainMatched).toBe(true);
    expect(res.isFreeEmail).toBe(false);
    expect(res.requiresExtraProof).toBe(false);
  });

  it('flags free email domains for extra proof and detects domain mismatch', () => {
    const freeRes = evaluateCompanyEmailDomain(
      'https://pacificshipping.com',
      'pacific.crewing@gmail.com',
    );
    expect(freeRes.isFreeEmail).toBe(true);
    expect(freeRes.requiresExtraProof).toBe(true);
    expect(freeRes.domainMatched).toBe(false);

    const mismatchRes = evaluateCompanyEmailDomain(
      'https://pacificshipping.com',
      'hr@othercompany.com',
    );
    expect(mismatchRes.isFreeEmail).toBe(false);
    expect(mismatchRes.domainMatched).toBe(false);
  });

  it('validates company onboarding, upload MIME list, and mandatory verification reason', () => {
    expect(
      validateDto(CreateCompanyDto, {
        legalName: 'Pacific Shipping Pvt Ltd',
        registrationNumber: 'CIN-12345',
        website: 'https://pacificshipping.com',
        businessEmail: 'crewing@pacificshipping.com',
      }),
    ).toHaveLength(0);

    const badMime = validateDto(UploadCompanyDocDto, {
      fileName: 'script.exe',
      mimeType: 'application/x-msdownload',
      contentBase64: 'AAAA',
    });
    expect(badMime.map((e) => e.property)).toContain('mimeType');

    const shortReason = validateDto(VerifyCompanyDecisionDto, {
      decision: 'REJECT',
      reason: 'no',
    });
    expect(shortReason.map((e) => e.property)).toContain('reason');
  });
});

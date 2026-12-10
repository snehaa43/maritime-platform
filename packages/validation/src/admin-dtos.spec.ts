import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AdminAuditLogQueryDto, AdminCompanyQueryDto, AdminUserQueryDto } from './admin-dtos';

function validateDto<T extends object>(cls: new () => T, payload: Record<string, unknown>) {
  const instance = plainToInstance(cls, payload);
  return {
    instance,
    errors: validateSync(instance, { whitelist: true, forbidNonWhitelisted: true }),
  };
}

describe('Phase 3 Admin Query DTOs', () => {
  it('applies pagination defaults and validates audit log filters', () => {
    const { instance, errors } = validateDto(AdminAuditLogQueryDto, {
      page: '2',
      limit: '25',
      action: 'ADMIN_LOGIN_SUCCESS',
      from: '2026-12-01',
      to: '2026-12-31',
    });
    expect(errors).toHaveLength(0);
    expect(instance.page).toBe(2);
    expect(instance.limit).toBe(25);
  });

  it('rejects page sizes > 100 and invalid enum filters on user/company queries', () => {
    const userRes = validateDto(AdminUserQueryDto, {
      limit: '500',
      role: 'NOT_A_ROLE',
    });
    expect(userRes.errors.map((e) => e.property)).toEqual(
      expect.arrayContaining(['limit', 'role']),
    );

    const companyRes = validateDto(AdminCompanyQueryDto, {
      verificationStatus: 'APPROVED_AUTO',
    });
    expect(companyRes.errors.map((e) => e.property)).toContain('verificationStatus');
  });
});

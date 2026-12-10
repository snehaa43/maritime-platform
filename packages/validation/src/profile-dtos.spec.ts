import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateSeaServiceDto, UpsertApplicantProfileDto, formatInrFromPaise } from './profile-dtos';

function validateDto<T extends object>(cls: new () => T, payload: Record<string, unknown>) {
  const instance = plainToInstance(cls, payload);
  return validateSync(instance, { whitelist: true, forbidNonWhitelisted: true });
}

describe('Phase 2 Applicant Profile DTOs', () => {
  it('validates experienced seafarer profile with INR integer paise salary', () => {
    const errors = validateDto(UpsertApplicantProfileDto, {
      isStudent: false,
      fullName: 'Capt. Vikram Rao',
      nationality: 'Indian',
      languages: ['English', 'Hindi'],
      contactEmail: 'seafarer.demo@example.com',
      contactPhone: '+919876543210',
      departmentId: 'dept_deck',
      rankId: 'rank_master',
      vesselTypeIds: ['vt_tanker'],
      availabilityDate: '2026-12-20',
      expectedSalaryPaise: 45000000,
      yearsOfExperience: 12,
    });
    expect(errors).toHaveLength(0);
    expect(formatInrFromPaise(45000000)).toBe('INR 4,50,000');
  });

  it('requires departmentId and rankId for non-student seafarers', () => {
    const errors = validateDto(UpsertApplicantProfileDto, {
      isStudent: false,
      fullName: 'Asha Nair',
      nationality: 'Indian',
      languages: ['English'],
    });
    const failedFields = errors.map((e) => e.property);
    expect(failedFields).toContain('departmentId');
    expect(failedFields).toContain('rankId');
  });

  it('validates student/cadet mode without requiring sea rank/department and enforces institute fields', () => {
    const invalidErrors = validateDto(UpsertApplicantProfileDto, {
      isStudent: true,
      fullName: 'Rohan Kulkarni',
      nationality: 'Indian',
      languages: ['English'],
    });
    const missing = invalidErrors.map((e) => e.property);
    expect(missing).toContain('instituteName');
    expect(missing).toContain('courseName');
    expect(missing).toContain('expectedGraduationDate');

    const validErrors = validateDto(UpsertApplicantProfileDto, {
      isStudent: true,
      fullName: 'Rohan Kulkarni',
      nationality: 'Indian',
      languages: ['English', 'Marathi'],
      instituteName: 'Tolani Maritime Institute',
      courseName: 'B.Tech Marine Engineering',
      expectedGraduationDate: '2027-06-15',
    });
    expect(validErrors).toHaveLength(0);
  });

  it('rejects negative INR salary paise and validates sea service entries', () => {
    const salaryErr = validateDto(UpsertApplicantProfileDto, {
      isStudent: false,
      fullName: 'Capt. Vikram Rao',
      nationality: 'Indian',
      languages: ['English'],
      departmentId: 'dept_deck',
      rankId: 'rank_master',
      expectedSalaryPaise: -100,
    });
    expect(salaryErr.map((e) => e.property)).toContain('expectedSalaryPaise');

    const seaServiceErr = validateDto(CreateSeaServiceDto, {
      vesselName: 'MV Pacific Star',
      vesselTypeId: 'vt_lng',
      rankId: 'rank_2o',
      companyName: 'Oceanic Crewing Pvt Ltd',
      fromDate: '2024-01-10',
      toDate: '2024-09-18',
    });
    expect(seaServiceErr).toHaveLength(0);
  });
});

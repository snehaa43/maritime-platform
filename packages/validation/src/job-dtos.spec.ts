import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateApplicationDto,
  CreateJobDto,
  JobSearchQueryDto,
  mapRecruiterStageToApplicantStatus,
  normalizeStringList,
  UpdateApplicationStageDto,
} from './job-dtos';

describe('Phase 5 job and application validation helpers and DTOs', () => {
  it('maps recruiter pipeline stages to applicant-visible tracker statuses per ADR 0004', () => {
    expect(mapRecruiterStageToApplicantStatus('NEW')).toBe('SENT');
    expect(mapRecruiterStageToApplicantStatus('VIEWED')).toBe('VIEWED');
    expect(mapRecruiterStageToApplicantStatus('SHORTLISTED')).toBe('SHORTLISTED');
    expect(mapRecruiterStageToApplicantStatus('INTERVIEW')).toBe('SHORTLISTED');
    expect(mapRecruiterStageToApplicantStatus('OFFERED')).toBe('SHORTLISTED');
    expect(mapRecruiterStageToApplicantStatus('HIRED')).toBe('HIRED');
    expect(mapRecruiterStageToApplicantStatus('REJECTED')).toBe('REJECTED');
  });

  it('normalizes trimmed deduplicated document/tag string lists cleanly', () => {
    expect(normalizeStringList([' Passport ', 'passport', 'CDC', '  ', 'STCW COP'])).toEqual([
      'Passport',
      'CDC',
      'STCW COP',
    ]);
  });

  it('validates CreateJobDto required fields, INR salary bounds, and duration bounds', async () => {
    const valid = plainToInstance(CreateJobDto, {
      title: 'Chief Officer - Oil Tanker',
      rankId: 'rank-1',
      vesselTypeId: 'vt-1',
      location: 'Mumbai, India',
      salaryMinPaise: 55000000,
      salaryMaxPaise: 65000000,
      joinDate: '2026-07-15',
      durationMonths: 6,
      requiredDocuments: ['Passport', 'CDC', 'COC'],
    });
    expect(await validate(valid)).toHaveLength(0);

    const invalid = plainToInstance(CreateJobDto, {
      title: 'AB',
      rankId: '',
      vesselTypeId: '',
      location: 'X',
      salaryMinPaise: 10,
      joinDate: 'bad-date',
      durationMonths: 0,
      requiredDocuments: [],
    });
    expect((await validate(invalid)).length).toBeGreaterThanOrEqual(5);
  });

  it('validates JobSearchQueryDto pagination and filter bounds', async () => {
    const query = plainToInstance(JobSearchQueryDto, {
      page: '2',
      limit: '15',
      minSalaryPaise: '40000000',
      maxDurationMonths: '9',
      location: 'Chennai',
    });
    expect(await validate(query)).toHaveLength(0);
    expect(query.page).toBe(2);
    expect(query.limit).toBe(15);
    expect(query.maxDurationMonths).toBe(9);
  });

  it('validates CreateApplicationDto and UpdateApplicationStageDto bounds', async () => {
    const applyDto = plainToInstance(CreateApplicationDto, {
      attachedDocumentLabels: ['Passport', 'CDC'],
    });
    expect(await validate(applyDto)).toHaveLength(0);

    const stageDto = plainToInstance(UpdateApplicationStageDto, {
      stage: 'INTERVIEW',
      notes: 'Strong tanker sea service history',
      tags: ['tanker', 'immediate'],
    });
    expect(await validate(stageDto)).toHaveLength(0);

    const badStage = plainToInstance(UpdateApplicationStageDto, {
      stage: 'INVALID_STAGE',
    });
    expect(await validate(badStage)).toHaveLength(1);
  });
});

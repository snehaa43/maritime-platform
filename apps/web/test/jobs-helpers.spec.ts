import type { ApplicantProfile, JobItem, RecruiterApplicationItem } from '@maritime/contracts';
import { JOBS_COPY } from '../src/copy/jobs';
import {
  applicantStatusTone,
  deriveCvJobMatchFilters,
  formatJobSalaryRange,
  jobStatusTone,
  paiseToRupeesString,
  parseCommaSeparated,
  parseRupeesToPaise,
  summarizeJobApplications,
} from '../src/lib/jobs-helpers';

describe('Phase 5 jobs helpers and UI copy', () => {
  it('formats INR monthly job salary ranges from paise cleanly', () => {
    expect(formatJobSalaryRange(55000000, 65000000)).toBe('INR 5,50,000 – INR 6,50,000 / monthly');
    expect(formatJobSalaryRange(45000000, null)).toBe('INR 4,50,000 / monthly');
    expect(parseRupeesToPaise('550000')).toBe(55000000);
    expect(parseRupeesToPaise('')).toBeUndefined();
    expect(paiseToRupeesString(55000000)).toBe('550000');
  });

  it('parses comma-separated tags and maps badge tones cleanly', () => {
    expect(parseCommaSeparated('Passport, CDC,  , COC ')).toEqual(['Passport', 'CDC', 'COC']);
    expect(applicantStatusTone('HIRED')).toBe('success');
    expect(applicantStatusTone('SHORTLISTED')).toBe('navy');
    expect(applicantStatusTone('VIEWED')).toBe('amber');
    expect(applicantStatusTone('WITHDRAWN')).toBe('danger');
    expect(jobStatusTone('OPEN')).toBe('success');
    expect(jobStatusTone('PAUSED')).toBe('amber');
  });

  it('externalizes Phase 5 copy in English resource file', () => {
    expect(JOBS_COPY.detail.oneTapTitle).toContain('One-Tap');
    expect(JOBS_COPY.tracker.notViewedYet).toContain('Not viewed');
    expect(JOBS_COPY.recruiterJobs.verificationBlockedTitle).toBe('Verified Company Required');
  });

  it('derives CV-aligned job match filters cleanly', () => {
    expect(deriveCvJobMatchFilters(null)).toEqual({
      hasCriteria: false,
      filters: {},
      criteriaLabels: [],
    });

    const baseProfile: ApplicantProfile = {
      id: 'prof-1',
      userId: 'user-1',
      isStudent: false,
      fullName: 'Capt. Vikram Rao',
      dateOfBirth: null,
      nationality: 'Indian',
      languages: ['English'],
      city: null,
      stateOrRegion: null,
      country: 'India',
      contactEmail: 'seafarer.demo@example.com',
      contactPhone: '+919876543210',
      headline: null,
      departmentId: 'dept-deck',
      departmentName: 'Deck',
      rankId: 'rank-master',
      rankName: 'Master',
      vesselTypes: [
        { id: 'vt-tanker', code: 'OIL_TANKER', name: 'Oil Tanker', category: 'Tanker' },
        { id: 'vt-lng', code: 'LNG_CARRIER', name: 'LNG Carrier', category: 'Gas' },
      ],
      availabilityDate: null,
      expectedSalaryPaise: null,
      expectedSalaryCurrency: 'INR',
      expectedSalaryPeriod: 'MONTHLY',
      yearsOfExperience: 10,
      instituteName: null,
      courseName: null,
      expectedGraduationDate: null,
      seaServices: [],
    };

    expect(deriveCvJobMatchFilters(baseProfile)).toEqual({
      hasCriteria: true,
      filters: {
        rankId: 'rank-master',
        vesselTypeIds: 'vt-tanker,vt-lng',
      },
      criteriaLabels: ['Rank: Master', 'Vessel types: Oil Tanker, LNG Carrier'],
    });

    expect(
      deriveCvJobMatchFilters({
        ...baseProfile,
        isStudent: true,
        rankId: null,
        rankName: null,
        vesselTypes: [],
      }),
    ).toEqual({
      hasCriteria: true,
      filters: {
        departmentId: 'dept-deck',
      },
      criteriaLabels: ['Department: Deck'],
    });
  });

  it('aggregates recruiter applicant tracking counts per job and stage', () => {
    const baseJob: JobItem = {
      id: 'job-1',
      companyId: 'comp-1',
      companyName: 'Oceanic Shipping Pvt Ltd',
      title: 'Chief Officer - MR Oil Tanker',
      rankId: 'rank-co',
      rankName: 'Chief Officer',
      departmentName: 'Deck',
      vesselTypeId: 'vt-tanker',
      vesselTypeName: 'Oil Tanker',
      location: 'Mumbai',
      salaryMinPaise: 55000000,
      salaryMaxPaise: 65000000,
      salaryCurrency: 'INR',
      salaryPeriod: 'MONTHLY',
      joinDate: '2026-07-15',
      durationMonths: 6,
      requiredDocuments: ['Passport', 'CDC'],
      description: null,
      status: 'OPEN',
      applicationsCount: 3,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };

    const jobs: JobItem[] = [
      { ...baseJob, id: 'job-0', applicationsCount: 0, status: 'PAUSED' },
      baseJob,
    ];

    const appBase: RecruiterApplicationItem = {
      id: 'app-1',
      jobId: 'job-1',
      jobTitle: baseJob.title,
      recruiterStage: 'NEW',
      applicantStatus: 'SENT',
      recruiterNotes: null,
      tags: [],
      attachedDocumentLabels: ['Passport'],
      viewedAt: null,
      withdrawnAt: null,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
      applicant: {
        userId: 'u-1',
        fullName: 'Vikram Rao',
        isStudent: false,
        headline: 'Chief Officer',
        rankName: 'Chief Officer',
        nationality: 'Indian',
        expectedSalaryPaise: 60000000,
        availabilityDate: '2026-07-01',
        yearsOfExperience: 8,
        contactEmail: 'v@example.com',
        contactPhone: '+919876543210',
      },
      seaServices: [],
      statusHistory: [],
    };

    const overview = summarizeJobApplications(jobs, {
      'job-1': [
        appBase,
        { ...appBase, id: 'app-2', recruiterStage: 'SHORTLISTED', applicantStatus: 'SHORTLISTED' },
        { ...appBase, id: 'app-3', recruiterStage: 'HIRED', applicantStatus: 'HIRED' },
      ],
    });

    expect(overview.totalJobs).toBe(2);
    expect(overview.openJobs).toBe(1);
    expect(overview.totalApplicants).toBe(3);
    expect(overview.newToReview).toBe(1);
    expect(overview.hiredCount).toBe(1);
    expect(overview.rows[0]?.job.id).toBe('job-1');
    expect(overview.rows[0]?.stageCounts.NEW).toBe(1);
    expect(overview.rows[0]?.stageCounts.SHORTLISTED).toBe(1);
    expect(overview.rows[0]?.stageCounts.HIRED).toBe(1);
    expect(overview.rows[1]?.totalApplied).toBe(0);
  });
});

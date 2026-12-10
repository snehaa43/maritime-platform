import { JOBS_COPY } from '../src/copy/jobs';
import {
  applicantStatusTone,
  formatJobSalaryRange,
  jobStatusTone,
  paiseToRupeesString,
  parseCommaSeparated,
  parseRupeesToPaise,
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
});

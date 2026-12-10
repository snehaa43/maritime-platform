import { PROFILE_COPY } from '../src/copy/profile';
import {
  formatSalaryDisplay,
  paiseToRupeesInput,
  parseLanguagesInput,
  rupeesInputToPaise,
} from '../src/lib/profile-helpers';

describe('Phase 2 profile helpers and copy', () => {
  it('converts monthly INR rupees input to integer paise and formats display cleanly', () => {
    expect(rupeesInputToPaise('450000')).toBe(45000000);
    expect(rupeesInputToPaise('')).toBeUndefined();
    expect(rupeesInputToPaise('-10')).toBeUndefined();
    expect(paiseToRupeesInput(45000000)).toBe('450000');
    expect(paiseToRupeesInput(null)).toBe('');
    expect(formatSalaryDisplay(45000000)).toBe('INR 4,50,000 / monthly');
    expect(formatSalaryDisplay(null)).toBe('Not specified');
  });

  it('parses comma-separated languages cleanly', () => {
    expect(parseLanguagesInput('English, Hindi , , Marathi ')).toEqual([
      'English',
      'Hindi',
      'Marathi',
    ]);
  });

  it('keeps profile UI copy in resource file with Phase 2/5 labels', () => {
    expect(PROFILE_COPY.summary.appliedEmpty).toContain('No job applications');
    expect(PROFILE_COPY.profileForm.salaryLabel).toContain('INR');
    expect(PROFILE_COPY.profileForm.salaryHint).toContain('paise');
  });
});

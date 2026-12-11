import {
  buildActivitySeries,
  buildSmoothAreaPath,
  formatDashboardMetric,
} from '../src/components/profile/applicant-dashboard-section';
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
    expect(PROFILE_COPY.dashboard.heading).toBe('Dashboard');
  });

  it('formats dashboard KPI metrics and generates smooth spline paths cleanly', () => {
    expect(formatDashboardMetric(0)).toBe('00');
    expect(formatDashboardMetric(7)).toBe('07');
    expect(formatDashboardMetric(1700)).toBe('1.7k');

    const series = buildActivitySeries('day', [], 4, '__ALL__');
    expect(series).toHaveLength(7);
    expect(series[0]?.label).toBe('Sun');

    const { linePath, areaPath } = buildSmoothAreaPath(
      [
        { x: 0, y: 100 },
        { x: 100, y: 50 },
        { x: 200, y: 80 },
      ],
      180,
    );
    expect(linePath).toContain('C ');
    expect(areaPath).toContain('Z');
  });
});

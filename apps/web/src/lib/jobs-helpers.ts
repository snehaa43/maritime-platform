import { formatInrFromPaise } from '@maritime/validation';

export function formatJobSalaryRange(minPaise: number, maxPaise?: number | null): string {
  const minLabel = formatInrFromPaise(minPaise);
  if (maxPaise && maxPaise > minPaise) {
    return `${minLabel} – ${formatInrFromPaise(maxPaise)} / monthly`;
  }
  return `${minLabel} / monthly`;
}

export function parseRupeesToPaise(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return Math.round(parsed * 100);
}

export function paiseToRupeesString(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return '';
  return String(Math.round(paise / 100));
}

export function parseCommaSeparated(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function applicantStatusTone(
  status: string,
): 'navy' | 'amber' | 'success' | 'danger' | 'neutral' {
  switch (status) {
    case 'HIRED':
      return 'success';
    case 'SHORTLISTED':
      return 'navy';
    case 'VIEWED':
      return 'amber';
    case 'REJECTED':
    case 'WITHDRAWN':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function jobStatusTone(status: string): 'success' | 'amber' | 'neutral' {
  switch (status) {
    case 'OPEN':
      return 'success';
    case 'PAUSED':
      return 'amber';
    default:
      return 'neutral';
  }
}

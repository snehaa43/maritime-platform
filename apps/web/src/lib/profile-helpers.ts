import { formatInrFromPaise } from '@maritime/validation';

export function rupeesInputToPaise(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.round(parsed * 100);
}

export function paiseToRupeesInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return '';
  return String(Math.round(paise / 100));
}

export function parseLanguagesInput(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function formatSalaryDisplay(paise: number | null | undefined, period = 'MONTHLY'): string {
  if (paise === null || paise === undefined) return 'Not specified';
  return `${formatInrFromPaise(paise)} / ${period.toLowerCase()}`;
}

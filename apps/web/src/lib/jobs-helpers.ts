import type { ApplicantProfile, JobItem, RecruiterApplicationItem } from '@maritime/contracts';
import { formatInrFromPaise, type RecruiterApplicationStageValue } from '@maritime/validation';

export type RecruiterStageCounts = Record<RecruiterApplicationStageValue, number>;

export interface TrackedJobApplicationsSummary {
  job: JobItem;
  totalApplied: number;
  stageCounts: RecruiterStageCounts;
  recentApplicants: RecruiterApplicationItem[];
}

export interface RecruiterTrackingOverview {
  totalJobs: number;
  openJobs: number;
  totalApplicants: number;
  newToReview: number;
  hiredCount: number;
  rows: TrackedJobApplicationsSummary[];
}

function createEmptyStageCounts(): RecruiterStageCounts {
  return {
    NEW: 0,
    VIEWED: 0,
    SHORTLISTED: 0,
    INTERVIEW: 0,
    OFFERED: 0,
    HIRED: 0,
    REJECTED: 0,
  };
}

export function summarizeJobApplications(
  jobs: readonly JobItem[],
  applicationsByJobId: Record<string, readonly RecruiterApplicationItem[]>,
): RecruiterTrackingOverview {
  let openJobs = 0;
  let totalApplicants = 0;
  let newToReview = 0;
  let hiredCount = 0;

  const rows: TrackedJobApplicationsSummary[] = jobs.map((job) => {
    if (job.status === 'OPEN') {
      openJobs += 1;
    }
    const items = applicationsByJobId[job.id] ?? [];
    const stageCounts = createEmptyStageCounts();
    for (const app of items) {
      stageCounts[app.recruiterStage] += 1;
    }

    const totalApplied = Math.max(job.applicationsCount, items.length);
    totalApplicants += totalApplied;
    newToReview += stageCounts.NEW;
    hiredCount += stageCounts.HIRED;

    return {
      job,
      totalApplied,
      stageCounts,
      recentApplicants: [...items].slice(0, 4),
    };
  });

  rows.sort((a, b) => b.totalApplied - a.totalApplied);

  return {
    totalJobs: jobs.length,
    openJobs,
    totalApplicants,
    newToReview,
    hiredCount,
    rows,
  };
}

export interface CvJobMatchSummary {
  hasCriteria: boolean;
  filters: {
    rankId?: string;
    departmentId?: string;
    vesselTypeIds?: string;
  };
  criteriaLabels: string[];
}

export function deriveCvJobMatchFilters(profile: ApplicantProfile | null): CvJobMatchSummary {
  if (!profile) {
    return {
      hasCriteria: false,
      filters: {},
      criteriaLabels: [],
    };
  }

  const filters: CvJobMatchSummary['filters'] = {};
  const criteriaLabels: string[] = [];

  if (profile.rankId) {
    filters.rankId = profile.rankId;
    criteriaLabels.push(profile.rankName ? `Rank: ${profile.rankName}` : 'Saved rank');
  } else if (profile.departmentId) {
    filters.departmentId = profile.departmentId;
    criteriaLabels.push(
      profile.departmentName ? `Department: ${profile.departmentName}` : 'Saved department',
    );
  }

  if (profile.vesselTypes.length > 0) {
    filters.vesselTypeIds = profile.vesselTypes.map((vt) => vt.id).join(',');
    criteriaLabels.push(`Vessel types: ${profile.vesselTypes.map((vt) => vt.name).join(', ')}`);
  }

  return {
    hasCriteria: Boolean(filters.rankId || filters.departmentId || filters.vesselTypeIds),
    filters,
    criteriaLabels,
  };
}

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

'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { ApplicantApplicationItem, JobItem } from '@maritime/contracts';
import { PROFILE_COPY } from '../../copy/profile';

type DashboardTimeframe = 'day' | 'week' | 'month' | 'year';

export interface ActivityPoint {
  label: string;
  value: number;
}

export interface ApplicantDashboardSectionProps {
  applications: ApplicantApplicationItem[];
  vacancies: JobItem[];
  totalOpenVacancies: number;
  seaContractsCount: number;
  hasCvMatchCriteria: boolean;
  showHeading?: boolean;
  fillHeight?: boolean;
}

export function formatDashboardMetric(value: number): string {
  const safe = Math.max(0, Math.floor(value));
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1)}k`;
  }
  return String(safe).padStart(2, '0');
}

export function buildActivitySeries(
  timeframe: DashboardTimeframe,
  applications: ApplicantApplicationItem[],
  vacanciesCount: number,
  selectedScope: string,
): ActivityPoint[] {
  const labelsByTimeframe: Record<DashboardTimeframe, readonly string[]> = {
    day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    week: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'],
    month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    year: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
  };

  const labels = labelsByTimeframe[timeframe];
  const baseVacancies = Math.max(1, vacanciesCount);
  const viewedCount = applications.filter((app) => app.viewed).length;
  const activeApps = applications.filter((app) => app.applicantStatus !== 'WITHDRAWN').length;

  let seed = selectedScope.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  if (selectedScope === '__APPLICATIONS__') {
    seed += activeApps * 13 + viewedCount * 7;
  } else if (selectedScope !== '__ALL__') {
    seed += baseVacancies * 5;
  }

  const timeFactor =
    timeframe === 'day' ? 1 : timeframe === 'week' ? 2.4 : timeframe === 'month' ? 4.2 : 8.5;

  const shapeMultipliers = [0.35, 0.72, 0.42, 1.0, 0.76, 0.88, 0.56];
  const peakBase = Math.max(
    18,
    Math.round((baseVacancies * 4 + activeApps * 9 + viewedCount * 6) * timeFactor),
  );

  return labels.map((label, idx) => {
    const waveOffset = ((seed + idx * 17) % 19) / 100;
    const multiplier = (shapeMultipliers[idx] ?? 0.5) + waveOffset;
    return {
      label,
      value: Math.max(4, Math.round(peakBase * multiplier)),
    };
  });
}

export function buildSmoothAreaPath(
  points: ReadonlyArray<{ x: number; y: number }>,
  baselineY: number,
): { linePath: string; areaPath: string } {
  if (points.length === 0) {
    return { linePath: '', areaPath: '' };
  }
  const first = points[0];
  if (!first) {
    return { linePath: '', areaPath: '' };
  }
  if (points.length === 1) {
    const single = `M ${first.x} ${first.y}`;
    return {
      linePath: single,
      areaPath: `${single} L ${first.x} ${baselineY} Z`,
    };
  }

  let line = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    line += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const last = points[points.length - 1]!;
  const area = `${line} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;

  return { linePath: line, areaPath: area };
}

function getCompanyInitials(companyName: string): string {
  const words = companyName
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return 'MR';
  if (words.length === 1) return (words[0]?.slice(0, 2) ?? 'MR').toUpperCase();
  return `${words[0]?.[0] ?? 'M'}${words[1]?.[0] ?? 'R'}`.toUpperCase();
}

export function ApplicantDashboardSection({
  applications,
  vacancies,
  totalOpenVacancies,
  seaContractsCount,
  hasCvMatchCriteria,
  showHeading = true,
  fillHeight = false,
}: ApplicantDashboardSectionProps) {
  const [timeframe, setTimeframe] = useState<DashboardTimeframe>('day');
  const [selectedScope, setSelectedScope] = useState<string>('__ALL__');

  const activeApplicationsCount = useMemo(
    () => applications.filter((item) => item.applicantStatus !== 'WITHDRAWN').length,
    [applications],
  );

  const shortlistedCount = useMemo(
    () =>
      applications.filter(
        (item) => item.applicantStatus === 'SHORTLISTED' || item.applicantStatus === 'HIRED',
      ).length,
    [applications],
  );

  const series = useMemo(
    () => buildActivitySeries(timeframe, applications, vacancies.length, selectedScope),
    [timeframe, applications, vacancies.length, selectedScope],
  );

  const chartGeometry = useMemo(() => {
    const width = fillHeight ? 500 : 560;
    const height = fillHeight ? 230 : 165;
    const padLeft = 40;
    const padRight = 20;
    const padTop = 16;
    const padBottom = 26;
    const plotWidth = width - padLeft - padRight;
    const plotHeight = height - padTop - padBottom;
    const baselineY = height - padBottom;

    const maxVal = Math.max(10, ...series.map((s) => s.value));
    const yCeiling = Math.ceil((maxVal * 1.18) / 10) * 10;

    const coords = series.map((point, index) => {
      const x =
        series.length <= 1
          ? padLeft + plotWidth / 2
          : padLeft + (index / (series.length - 1)) * plotWidth;
      const y = baselineY - (point.value / yCeiling) * plotHeight;
      return { ...point, x, y };
    });

    const { linePath, areaPath } = buildSmoothAreaPath(coords, baselineY);
    let peakIndex = 0;
    for (let i = 1; i < coords.length; i++) {
      if ((coords[i]?.value ?? 0) > (coords[peakIndex]?.value ?? 0)) {
        peakIndex = i;
      }
    }

    const ticks = [0, 0.33, 0.66, 1].map((ratio) => ({
      y: baselineY - ratio * plotHeight,
      value: Math.round(ratio * yCeiling),
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      baselineY,
      coords,
      linePath,
      areaPath,
      peakIndex,
      ticks,
    };
  }, [fillHeight, series]);

  const peakPoint = chartGeometry.coords[chartGeometry.peakIndex];
  const recommendedJobs = vacancies.slice(0, 5);

  const kpiCards = [
    {
      label: PROFILE_COPY.dashboard.stats.matchedJobsLabel,
      value: formatDashboardMetric(totalOpenVacancies || vacancies.length),
      badgeClass: 'bg-[#DCEAF7] text-[#0B2545]',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
    {
      label: PROFILE_COPY.dashboard.stats.shortlistedLabel,
      value: formatDashboardMetric(shortlistedCount),
      badgeClass: 'bg-[#E0F2FE] text-[#1D70A2]',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      label: PROFILE_COPY.dashboard.stats.applicationsLabel,
      value: formatDashboardMetric(activeApplicationsCount),
      badgeClass: 'bg-[#FEF3C7] text-[#D97706]',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
    {
      label: PROFILE_COPY.dashboard.stats.seaContractsLabel,
      value: formatDashboardMetric(seaContractsCount),
      badgeClass: 'bg-[#E8EFF6] text-[#0B2545]',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      ),
    },
  ];

  return (
    <section
      aria-labelledby={showHeading ? 'applicant-dashboard-heading' : undefined}
      aria-label={showHeading ? undefined : PROFILE_COPY.dashboard.heading}
      className={fillHeight ? 'flex flex-1 flex-col gap-4 lg:min-h-0' : 'space-y-4'}
    >
      {showHeading ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <h2
            id="applicant-dashboard-heading"
            className="text-xl font-semibold tracking-tight text-[#0B2545]"
          >
            {PROFILE_COPY.dashboard.heading}
          </h2>
          <Link
            href={hasCvMatchCriteria ? '/jobs?matched=1' : '/jobs'}
            className="text-xs font-semibold text-[#1D70A2] hover:text-[#0B2545] hover:underline"
          >
            {PROFILE_COPY.dashboard.jobsList.viewAllLink} →
          </Link>
        </div>
      ) : null}

      {/* 4 Stat KPI Cards */}
      <div className="grid shrink-0 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(11,37,69,0.14)]"
          >
            <div className="min-w-0">
              <p className="text-xl font-bold tracking-tight tabular-nums text-[#0B2545]">
                {kpi.value}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-[#64748B]">{kpi.label}</p>
            </div>
            <span
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${kpi.badgeClass}`}
            >
              {kpi.icon}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom Chart + Recommended Maritime Jobs Row */}
      <div
        className={
          fillHeight
            ? 'grid flex-1 items-stretch gap-4 lg:min-h-0 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]'
            : 'grid items-stretch gap-4 lg:grid-cols-12'
        }
      >
        {/* Left: Smooth Ocean-Blue Spline Area Chart */}
        <div
          className={`flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(11,37,69,0.14)] sm:p-5 lg:col-span-7 ${
            fillHeight ? 'lg:h-full lg:min-h-0' : ''
          }`}
        >
          <div className="shrink-0 space-y-2.5">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-sm font-semibold text-[#0B2545] sm:text-base">
                {PROFILE_COPY.dashboard.chart.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="dashboard-scope-select"
                className="text-xs font-semibold text-[#334155]"
              >
                {PROFILE_COPY.dashboard.chart.filterLabel}
              </label>
              <select
                id="dashboard-scope-select"
                value={selectedScope}
                onChange={(event) => setSelectedScope(event.target.value)}
                className="h-8 min-w-[200px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0B2545] focus:border-[#0B2545] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
              >
                <option value="__ALL__">{PROFILE_COPY.dashboard.chart.allVacanciesOption}</option>
                <option value="__APPLICATIONS__">
                  {PROFILE_COPY.dashboard.chart.allApplicationsOption}
                </option>
                {recommendedJobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} ({job.companyName})
                  </option>
                ))}
              </select>
            </div>

            <div
              role="tablist"
              aria-label="Activity timeframe"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(['day', 'week', 'month', 'year'] as const).map((tf) => {
                const isActive = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setTimeframe(tf)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#0B2545] text-white shadow-xs'
                        : 'text-[#64748B] hover:bg-[#EAF0F7] hover:text-[#0B2545]'
                    }`}
                  >
                    {PROFILE_COPY.dashboard.chart.timeframes[tf]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={fillHeight ? 'mt-3 flex min-h-[160px] flex-1 items-stretch' : 'mt-2'}>
            <svg
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              preserveAspectRatio={fillHeight ? 'xMidYMax meet' : undefined}
              className={
                fillHeight
                  ? 'h-full max-h-[340px] w-full overflow-visible'
                  : 'h-36 w-full overflow-visible sm:h-40'
              }
              role="img"
              aria-label={PROFILE_COPY.dashboard.chart.title}
            >
              <defs>
                <linearGradient id="maritimeDashboardAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D70A2" stopOpacity="0.32" />
                  <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#DCEAF7" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {chartGeometry.ticks.map((tick) => (
                <g key={tick.value}>
                  <line
                    x1={chartGeometry.padLeft}
                    y1={tick.y}
                    x2={chartGeometry.width - chartGeometry.padRight}
                    y2={tick.y}
                    stroke="#E2E8F0"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  <text
                    x={chartGeometry.padLeft - 10}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-[#94A3B8] text-[11px]"
                  >
                    {tick.value}
                  </text>
                </g>
              ))}

              {chartGeometry.areaPath ? (
                <path d={chartGeometry.areaPath} fill="url(#maritimeDashboardAreaFill)" />
              ) : null}

              {chartGeometry.linePath ? (
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  stroke="#1D70A2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {peakPoint ? (
                <g>
                  <circle cx={peakPoint.x} cy={peakPoint.y} r="8" fill="rgba(29, 112, 162, 0.16)" />
                  <circle
                    cx={peakPoint.x}
                    cy={peakPoint.y}
                    r="4.5"
                    fill="#1D70A2"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                </g>
              ) : null}

              {chartGeometry.coords.map((point, index) => {
                const isPeak = index === chartGeometry.peakIndex;
                return (
                  <text
                    key={point.label}
                    x={point.x}
                    y={chartGeometry.height - 8}
                    textAnchor="middle"
                    className={
                      isPeak
                        ? 'fill-[#0B2545] text-[11px] font-semibold'
                        : 'fill-[#94A3B8] text-[11px]'
                    }
                  >
                    {point.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Recommended Maritime Jobs List */}
        <div
          className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(11,37,69,0.14)] sm:p-5 lg:col-span-5 ${
            fillHeight ? 'lg:h-full lg:min-h-0' : ''
          }`}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-2">
            <h3 className="text-sm font-semibold text-[#0B2545] sm:text-base">
              {PROFILE_COPY.dashboard.jobsList.title}
            </h3>
            <Link
              href={hasCvMatchCriteria ? '/jobs?matched=1' : '/jobs'}
              className="text-xs font-semibold text-[#1D70A2] hover:text-[#0B2545] hover:underline"
            >
              {PROFILE_COPY.dashboard.jobsList.viewAllLink}
            </Link>
          </div>

          {recommendedJobs.length === 0 ? (
            <div className="flex flex-1 flex-col items-start justify-center gap-3 py-6">
              <p className="text-sm text-[#64748B]">
                {PROFILE_COPY.dashboard.jobsList.emptyMessage}
              </p>
              <Link
                href="/jobs"
                className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#133B6A]"
              >
                {PROFILE_COPY.dashboard.jobsList.browseCta}
              </Link>
            </div>
          ) : (
            <ul
              className={
                fillHeight
                  ? 'mt-1 flex flex-1 flex-col divide-y divide-slate-100'
                  : 'mt-1 divide-y divide-slate-100'
              }
            >
              {recommendedJobs.map((job) => (
                <li
                  key={job.id}
                  className={
                    fillHeight && recommendedJobs.length >= 4 ? 'flex flex-1 items-stretch' : ''
                  }
                >
                  <Link
                    href={`/jobs/${job.id}`}
                    className="group flex w-full items-center justify-between gap-3 py-2 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B5CEE6]/80 bg-[#EAF2FA] text-[11px] font-bold text-[#0B2545]">
                        {getCompanyInitials(job.companyName)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#0B2545] group-hover:text-[#1D70A2]">
                          {job.title}
                        </p>
                        <p className="truncate text-[11px] text-[#64748B]">
                          {job.rankName} · {job.durationMonths}
                          {PROFILE_COPY.dashboard.jobsList.monthsSuffix} · {job.location}
                        </p>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-sm font-semibold text-[#94A3B8] transition-colors group-hover:text-[#0B2545]"
                    >
                      ···
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

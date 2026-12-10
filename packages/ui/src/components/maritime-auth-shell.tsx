import type { ReactNode } from 'react';

export interface MaritimeStatItem {
  value: string;
  label: string;
}

export interface MaritimeAuthShellProps {
  badgeText: string;
  headlinePrimary: string;
  headlineAccent: string;
  subtitle: string;
  stats?: readonly MaritimeStatItem[];
  topBar?: ReactNode;
  backgroundImageUrl?: string;
  enableDynamicEffects?: boolean;
  children: ReactNode;
}

/**
 * Maritime hero + auth card shell derived faithfully from the supplied reference screenshot.
 */
export function MaritimeAuthShell({
  badgeText,
  headlinePrimary,
  headlineAccent,
  subtitle,
  stats,
  topBar,
  backgroundImageUrl,
  enableDynamicEffects = true,
  children,
}: MaritimeAuthShellProps) {
  return (
    <div
      className="relative min-h-screen overflow-hidden text-white"
      style={{
        background:
          'radial-gradient(circle at 68% 62%, rgba(226, 142, 40, 0.24) 0%, rgba(19, 59, 106, 0.45) 36%, rgba(7, 26, 51, 1) 78%), linear-gradient(135deg, #071A33 0%, #0B2545 52%, #133B6A 100%)',
      }}
    >
      {backgroundImageUrl ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${backgroundImageUrl}")` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(105deg, rgba(7, 26, 51, 0.80) 0%, rgba(11, 37, 69, 0.52) 48%, rgba(7, 26, 51, 0.34) 100%)',
            }}
          />
        </>
      ) : null}

      {/* Nautical cartographic grid & compass motif */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        className={`pointer-events-none absolute inset-0 h-full w-full ${
          backgroundImageUrl ? 'opacity-15' : 'opacity-20'
        }`}
        preserveAspectRatio="xMidYMid slice"
      >
        <g stroke="#93C5FD" strokeWidth="0.75" fill="none">
          <ellipse cx="720" cy="450" rx="680" ry="620" />
          <ellipse cx="720" cy="450" rx="460" ry="620" />
          <ellipse cx="720" cy="450" rx="230" ry="620" />
          <line x1="720" y1="0" x2="720" y2="900" />
          <path d="M40 220 Q 720 310 1400 220" />
          <path d="M20 450 Q 720 510 1420 450" />
          <path d="M40 680 Q 720 620 1400 680" />
          <g transform="translate(1240, 175)">
            <g
              className={
                enableDynamicEffects
                  ? 'origin-center animate-[spin_90s_linear_infinite]'
                  : undefined
              }
            >
              <circle cx="0" cy="0" r="68" strokeDasharray="3 4" />
              <polygon points="0,-64 11,-11 64,0 11,11 0,64 -11,11 -64,0 -11,-11" />
              <polygon points="0,-38 6,-6 38,0 6,6 0,38 -6,6 -38,0 -6,-6" />
            </g>
          </g>
        </g>
      </svg>

      {enableDynamicEffects ? (
        <div
          aria-hidden="true"
          className="maritime-horizon-shimmer pointer-events-none absolute inset-x-0 bottom-0 h-44 opacity-40"
        />
      ) : null}

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-8 lg:px-12">
        {topBar ? <div className="pt-6 sm:pt-8">{topBar}</div> : null}

        <main
          className={`flex flex-1 flex-col justify-center ${topBar ? 'py-10 sm:py-12' : 'py-12'}`}
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <section className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#071A33]/75 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-200 uppercase backdrop-blur-xs">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  {enableDynamicEffects ? (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399] opacity-75" />
                  ) : null}
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34D399]" />
                </span>
                <span>{badgeText}</span>
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                {headlinePrimary} <span className="text-[#E28E28]">{headlineAccent}</span>
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-slate-200/90 sm:text-base">
                {subtitle}
              </p>

              {stats && stats.length > 0 ? (
                <dl className="grid max-w-md grid-cols-3 gap-6 pt-2">
                  {stats.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <dt className="text-[11px] font-medium tracking-wider text-slate-300 uppercase">
                        {item.label}
                      </dt>
                      <dd className="text-xl font-semibold text-white sm:text-2xl">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </section>

            <section className="lg:col-span-6 lg:flex lg:justify-end">
              <div className="w-full max-w-md rounded-xl bg-white text-[#0F172A] shadow-2xl">
                {children}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';
import { AUTH_COPY } from '../../copy/auth';
import { LandingHeader } from './landing-header';
import { LandingWaterCanvas } from './landing-water-canvas';

export interface LandingHeroShellProps {
  activePath?: '/' | '/register' | '/login' | '/verify-otp';
  children: ReactNode;
}

export function renderLandingStatIcon(index: number) {
  if (index === 0) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      >
        <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      >
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M8 12h8M12 9v6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
    </svg>
  );
}

export function LandingHeroIntro() {
  return (
    <>
      <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#D97706] uppercase">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
        </span>
        <span>{AUTH_COPY.hero.badge}</span>
      </div>

      <h1 className="text-4xl font-bold tracking-tight text-[#0B2545] sm:text-5xl sm:leading-[1.08]">
        {AUTH_COPY.hero.headlinePrimary}{' '}
        <span className="text-[#F59223]">{AUTH_COPY.hero.headlineAccent}</span>
      </h1>

      <p className="max-w-lg text-sm leading-relaxed text-[#334155] sm:text-base">
        {AUTH_COPY.hero.subtitle}
      </p>
    </>
  );
}

export function LandingStatCards({ className = '' }: { className?: string }) {
  return (
    <dl className={`grid grid-cols-1 gap-3.5 sm:grid-cols-3 ${className}`}>
      {AUTH_COPY.hero.stats.map((item, idx) => (
        <div
          key={item.label}
          className="flex items-center gap-3.5 rounded-2xl border border-white/70 bg-white/75 px-4 py-4 text-[#0B2545] shadow-[0_10px_28px_-12px_rgba(11,37,69,0.28)] backdrop-blur-md"
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B2545] text-white shadow-xs">
            {renderLandingStatIcon(idx)}
          </span>
          <div>
            <dd className="text-lg font-bold leading-tight text-[#0B2545]">{item.value}</dd>
            <dt className="mt-0.5 text-[11px] font-semibold tracking-wider text-[#475569] uppercase">
              {item.label}
            </dt>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function LandingAuthLayout({
  activePath,
  children,
}: {
  activePath: '/register' | '/login' | '/verify-otp';
  children: ReactNode;
}) {
  return (
    <LandingHeroShell activePath={activePath}>
      <div className="flex flex-1 flex-col justify-between gap-8 py-6 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <section className="space-y-5 lg:col-span-6">
            <LandingHeroIntro />
          </section>

          <section className="lg:col-span-6 lg:flex lg:justify-end">
            <div className="w-full max-w-md rounded-2xl border border-white/80 bg-white/95 text-[#0F172A] shadow-2xl backdrop-blur-md">
              {children}
            </div>
          </section>
        </div>

        <LandingStatCards className="max-w-3xl" />
      </div>
    </LandingHeroShell>
  );
}

export function LandingHeroShell({ activePath = '/', children }: LandingHeroShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#DCE5EF] text-[#0B2545]">
      {/* Static Arctic maritime ship hero image (boat remains completely sharp and still) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/landing-ship-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Dynamic ocean surface canvas clipped strictly to open sea and beneath the hull */}
      <LandingWaterCanvas />

      {/* Left-side sky readability wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(232, 239, 246, 0.90) 0%, rgba(226, 235, 244, 0.56) 44%, rgba(226, 235, 244, 0.08) 72%, transparent 100%)',
        }}
      />

      {/* Bottom ocean contrast gradient for card readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
        style={{
          background:
            'linear-gradient(to top, rgba(7, 26, 51, 0.58) 0%, rgba(11, 37, 69, 0.22) 55%, transparent 100%)',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-8 lg:px-12">
        <div className="pt-5 sm:pt-7">
          <LandingHeader activePath={activePath} />
        </div>

        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}

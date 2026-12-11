import type { ReactNode } from 'react';

export interface MaritimePageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  size?: 'compact' | 'sidebar' | 'wide';
  className?: string;
  children?: ReactNode;
}

export function MaritimePageBanner({
  eyebrow,
  title,
  subtitle,
  size = 'sidebar',
  className = '',
  children,
}: MaritimePageBannerProps) {
  const dimensionClass =
    size === 'compact'
      ? 'min-h-[104px] px-6 py-4 sm:px-8 sm:py-5'
      : size === 'wide'
        ? 'min-h-[210px] px-7 py-8 sm:min-h-[240px] sm:px-10 lg:min-h-[265px]'
        : 'min-h-[200px] px-7 py-8 sm:min-h-[225px] sm:px-10 lg:min-h-[245px]';

  return (
    <div
      className={`maritime-profile-banner relative flex items-center overflow-hidden rounded-2xl border border-white/25 shadow-md ${dimensionClass} ${className}`.trim()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(6, 28, 54, 0.78) 0%, rgba(10, 44, 78, 0.50) 48%, rgba(10, 44, 78, 0.14) 76%, transparent 100%)',
        }}
      />
      <div className="relative max-w-xl text-left">
        <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-200 drop-shadow-xs">
          <span>{eyebrow}</span>
          <span aria-hidden="true" className="h-px w-8 bg-white/55" />
        </p>
        <h1
          className={`font-extrabold tracking-wide text-white drop-shadow-[0_2px_8px_rgba(4,18,36,0.55)] ${
            size === 'compact' ? 'mt-1 text-xl sm:text-2xl' : 'mt-2 text-2xl sm:text-3xl'
          }`}
        >
          {title}
        </h1>
        <p
          className={`max-w-lg border-l-2 border-white/75 pl-3.5 leading-relaxed font-medium text-white/95 drop-shadow-[0_1px_4px_rgba(4,18,36,0.45)] ${
            size === 'compact' ? 'mt-1.5 text-xs sm:text-sm' : 'mt-3 text-sm'
          }`}
        >
          {subtitle}
        </p>
        {children ? <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div> : null}
      </div>
    </div>
  );
}

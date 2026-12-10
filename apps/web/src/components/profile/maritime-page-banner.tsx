import type { ReactNode } from 'react';

export interface MaritimePageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  size?: 'sidebar' | 'wide';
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
    size === 'wide'
      ? 'min-h-[210px] sm:min-h-[260px] lg:min-h-[305px] sm:pl-[240px] sm:pr-[185px] sm:pb-12'
      : 'min-h-[210px] sm:min-h-[245px] lg:min-h-[275px] sm:pl-[195px] sm:pr-[150px] sm:pb-12';

  return (
    <div
      className={`maritime-profile-banner relative flex items-center overflow-hidden rounded-2xl border border-[#CBD5E1]/90 px-6 py-7 shadow-sm ${dimensionClass} ${className}`.trim()}
    >
      <div className="relative rounded-xl bg-white/75 p-4 backdrop-blur-[2px] sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#133B6A]/85">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#0B2545] sm:text-[28px]">
          {title}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#334155]">{subtitle}</p>
        {children ? <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div> : null}
      </div>
    </div>
  );
}

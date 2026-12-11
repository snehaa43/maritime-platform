'use client';

import { useEffect, useRef } from 'react';

export interface ObjectCoverLayout {
  scale: number;
  offsetX: number;
  offsetY: number;
}

/**
 * Water-only polygon in normalized [x, y] image space (matching landing-ship-hero.jpg).
 * Follows the open horizon on both sides and traces strictly beneath the vessel hull
 * and stern so the boat itself remains pixel-sharp and stationary.
 */
export const LANDING_WATER_POLYGON: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.632],
  [0.515, 0.632],
  [0.515, 0.692],
  [0.558, 0.744],
  [0.625, 0.752],
  [0.72, 0.746],
  [0.815, 0.729],
  [0.888, 0.708],
  [0.905, 0.688],
  [0.905, 0.632],
  [1.0, 0.632],
  [1.0, 1.0],
  [0.0, 1.0],
];

const HORIZON_Y_FRAC = 0.632;

const WAKE_RIPPLES: ReadonlyArray<{
  originX: number;
  originY: number;
  spanX: number;
  spanY: number;
  phaseOffset: number;
  speed: number;
}> = [
  { originX: 0.56, originY: 0.748, spanX: -0.14, spanY: 0.14, phaseOffset: 0.0, speed: 0.42 },
  { originX: 0.58, originY: 0.752, spanX: -0.09, spanY: 0.19, phaseOffset: 0.35, speed: 0.38 },
  { originX: 0.62, originY: 0.755, spanX: 0.16, spanY: 0.16, phaseOffset: 0.18, speed: 0.4 },
  { originX: 0.69, originY: 0.75, spanX: 0.21, spanY: 0.18, phaseOffset: 0.52, speed: 0.36 },
  { originX: 0.77, originY: 0.738, spanX: 0.19, spanY: 0.2, phaseOffset: 0.75, speed: 0.34 },
  { originX: 0.85, originY: 0.718, spanX: 0.14, spanY: 0.22, phaseOffset: 0.9, speed: 0.35 },
];

const FOREGROUND_CRESTS: ReadonlyArray<{
  xFrac: number;
  yFrac: number;
  widthFrac: number;
  phaseOffset: number;
  speed: number;
}> = [
  { xFrac: 0.12, yFrac: 0.74, widthFrac: 0.16, phaseOffset: 0.0, speed: 0.28 },
  { xFrac: 0.32, yFrac: 0.79, widthFrac: 0.2, phaseOffset: 0.27, speed: 0.24 },
  { xFrac: 0.21, yFrac: 0.88, widthFrac: 0.24, phaseOffset: 0.58, speed: 0.22 },
  { xFrac: 0.46, yFrac: 0.85, widthFrac: 0.18, phaseOffset: 0.14, speed: 0.26 },
  { xFrac: 0.68, yFrac: 0.84, widthFrac: 0.2, phaseOffset: 0.44, speed: 0.25 },
  { xFrac: 0.86, yFrac: 0.89, widthFrac: 0.17, phaseOffset: 0.72, speed: 0.23 },
  { xFrac: 0.38, yFrac: 0.94, widthFrac: 0.26, phaseOffset: 0.83, speed: 0.21 },
];

export function computeObjectCoverLayout(
  viewportWidth: number,
  viewportHeight: number,
  imageWidth: number,
  imageHeight: number,
): ObjectCoverLayout {
  if (viewportWidth <= 0 || viewportHeight <= 0 || imageWidth <= 0 || imageHeight <= 0) {
    return { scale: 1, offsetX: 0, offsetY: 0 };
  }
  const scale = Math.max(viewportWidth / imageWidth, viewportHeight / imageHeight);
  return {
    scale,
    offsetX: (viewportWidth - imageWidth * scale) / 2,
    offsetY: (viewportHeight - imageHeight * scale) / 2,
  };
}

export function computeWaveStripOffset(
  progress: number,
  timeSeconds: number,
): { dx: number; dy: number; alpha: number } {
  const clamped = Math.max(0, Math.min(1, progress));
  const amp = 0.12 + Math.pow(clamped, 0.85) * 1.0;
  const phase1 = clamped * 22 - timeSeconds * 2.35;
  const phase2 = clamped * 11 + timeSeconds * 1.45;
  return {
    dx: (Math.sin(phase1) * 7.5 + Math.cos(phase2) * 4.0) * amp,
    dy: Math.sin(phase1 * 0.75 + 1.1) * 2.2 * amp,
    alpha: clamped < 0.06 ? clamped / 0.06 : 1,
  };
}

function drawWaterFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  timeSeconds: number,
): void {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0 || cssWidth <= 0 || cssHeight <= 0) return;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cssWidth * dpr, cssHeight * dpr);

  const { scale, offsetX, offsetY } = computeObjectCoverLayout(cssWidth, cssHeight, iw, ih);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

  ctx.save();
  ctx.beginPath();
  LANDING_WATER_POLYGON.forEach(([xf, yf], index) => {
    const px = xf * iw;
    const py = yf * ih;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  });
  ctx.closePath();
  ctx.clip();

  // Pass 1: Perspective horizontal ocean strips shifting the photographed waves in motion.
  const horizonY = ih * HORIZON_Y_FRAC;
  const waterSpan = ih - horizonY;
  let sy = horizonY;

  while (sy < ih) {
    const progress = (sy - horizonY) / waterSpan;
    const stripH = 3 + progress * 5;
    const sampleH = Math.min(stripH + 1.5, ih - sy);
    if (sampleH <= 0) break;

    const { dx, dy, alpha } = computeWaveStripOffset(progress, timeSeconds);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, sy, iw, sampleH, dx, sy + dy, iw, sampleH);

    // Clamp-fill side edge slivers so horizontal oscillation never exposes margins.
    if (dx > 0.5) {
      const edgeW = Math.min(24, Math.ceil(dx) + 2);
      ctx.drawImage(img, 0, sy, edgeW, sampleH, 0, sy + dy, edgeW, sampleH);
    } else if (dx < -0.5) {
      const edgeW = Math.min(24, Math.ceil(-dx) + 2);
      ctx.drawImage(img, iw - edgeW, sy, edgeW, sampleH, iw - edgeW, sy + dy, edgeW, sampleH);
    }

    sy += stripH;
  }

  // Pass 2: Animated wake ripples spreading outward from the hull & bow wave.
  ctx.lineCap = 'round';
  for (const wake of WAKE_RIPPLES) {
    const cycle = (timeSeconds * wake.speed + wake.phaseOffset) % 1;
    const fade = Math.sin(cycle * Math.PI);
    if (fade <= 0.02) continue;

    const cx = (wake.originX + wake.spanX * cycle) * iw;
    const cy = (wake.originY + wake.spanY * cycle) * ih;
    const halfSpan = (36 + cycle * 64) * (wake.spanX < 0 ? 0.9 : 1.15);

    ctx.globalAlpha = fade * 0.28;
    ctx.strokeStyle = 'rgba(240, 249, 255, 1)';
    ctx.lineWidth = 1.4 + cycle * 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, cy - 3);
    ctx.quadraticCurveTo(cx, cy + 5 + cycle * 4, cx + halfSpan, cy - 2);
    ctx.stroke();
  }

  // Pass 3: Subtle rolling sea-foam crest highlights across foreground swells.
  for (const crest of FOREGROUND_CRESTS) {
    const cycle = (timeSeconds * crest.speed + crest.phaseOffset) % 1;
    const fade = Math.sin(cycle * Math.PI);
    if (fade <= 0.02) continue;

    const x = (crest.xFrac + (cycle - 0.5) * 0.05) * iw;
    const y = (crest.yFrac + cycle * 0.028) * ih;
    const halfW = (crest.widthFrac * iw) / 2;

    ctx.globalAlpha = fade * 0.22;
    ctx.strokeStyle = 'rgba(224, 242, 254, 1)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - halfW, y);
    ctx.quadraticCurveTo(
      x,
      y - 4 + Math.sin(timeSeconds * 1.6 + crest.phaseOffset * 6) * 2,
      x + halfW,
      y + 1.5,
    );
    ctx.stroke();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

export function LandingWaterCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let isDisposed = false;
    let cssWidth = canvas.clientWidth;
    let cssHeight = canvas.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssWidth = rect.width;
      cssHeight = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.max(1, Math.round(cssWidth * dpr));
      const targetH = Math.max(1, Math.round(cssHeight * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncCanvasSize();

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasSize();
          })
        : null;
    observer?.observe(canvas);

    const img = new window.Image();
    img.src = '/images/landing-ship-hero.jpg';

    const startTime = performance.now();

    const tick = (now: number) => {
      if (isDisposed) return;
      if (!document.hidden && img.complete && img.naturalWidth > 0) {
        drawWaterFrame(ctx, img, cssWidth, cssHeight, dpr, (now - startTime) / 1000);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!isDisposed && rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      startLoop();
    } else {
      img.onload = startLoop;
    }

    return () => {
      isDisposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      img.onload = null;
      observer?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

import {
  computeObjectCoverLayout,
  computeWaveStripOffset,
  LANDING_WATER_POLYGON,
} from '../src/components/auth/landing-water-canvas';

describe('LandingWaterCanvas helpers', () => {
  it('computes centered object-cover layout across wider and narrower viewports', () => {
    const wide = computeObjectCoverLayout(1920, 900, 1344, 756);
    expect(wide.scale).toBeCloseTo(1920 / 1344, 5);
    expect(wide.offsetX).toBeCloseTo(0, 5);
    expect(wide.offsetY).toBeLessThan(0);

    const tall = computeObjectCoverLayout(390, 844, 1344, 756);
    expect(tall.scale).toBeCloseTo(844 / 756, 5);
    expect(tall.offsetX).toBeLessThan(0);
    expect(tall.offsetY).toBeCloseTo(0, 5);
  });

  it('keeps the water polygon strictly below the vessel hull waterline and horizon', () => {
    for (const [x, y] of LANDING_WATER_POLYGON) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0.632);
      expect(y).toBeLessThanOrEqual(1);
    }

    const hullPoints = LANDING_WATER_POLYGON.filter(([x, y]) => x > 0.52 && x < 0.9 && y < 1);
    expect(hullPoints.length).toBeGreaterThanOrEqual(5);
    for (const [, y] of hullPoints) {
      expect(y).toBeGreaterThanOrEqual(0.69);
    }
  });

  it('ramps wave displacement amplitude from calm near horizon to strong foreground swell', () => {
    const horizon = computeWaveStripOffset(0, 1.5);
    const mid = computeWaveStripOffset(0.4, 1.5);
    const foreground = computeWaveStripOffset(1, 1.5);

    expect(horizon.alpha).toBe(0);
    expect(mid.alpha).toBe(1);
    expect(Math.abs(horizon.dx)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(foreground.dx) + Math.abs(foreground.dy)).toBeGreaterThan(0);
  });
});

import {
  ART_REVEALED_HEIGHT,
  PULL_ART_HEIGHT,
  REFRESH_THRESHOLD,
  toCardGap,
  toFillHeight,
  toPullDistance,
} from '../pullMath';

describe('toPullDistance', () => {
  it('grows from where the list reached the top and never goes below zero', () => {
    expect(toPullDistance(40, 40)).toBe(0);
    expect(toPullDistance(20, 40)).toBe(0);
    expect(toPullDistance(140, 40)).toBeGreaterThan(0);
  });

  it('stops growing past the maximum', () => {
    expect(toPullDistance(2000, 0)).toBe(toPullDistance(3000, 0));
  });

  it('reaches the refresh height with a moderate pull', () => {
    expect(toPullDistance(160, 0)).toBeGreaterThanOrEqual(REFRESH_THRESHOLD);
  });
});

describe('toFillHeight', () => {
  it('stays empty until the whole icon is visible', () => {
    const empty = toFillHeight(0);
    expect(toFillHeight(ART_REVEALED_HEIGHT)).toBe(empty);
    expect(empty).toBeLessThan(4);
  });

  it('fills from the bottom while pulling and is full when refresh is ready', () => {
    const empty = toFillHeight(ART_REVEALED_HEIGHT);
    const middle = toFillHeight((ART_REVEALED_HEIGHT + REFRESH_THRESHOLD) / 2);
    const full = toFillHeight(REFRESH_THRESHOLD);

    expect(middle).toBeGreaterThan(empty);
    expect(full).toBeGreaterThan(middle);
    expect(full).toBeLessThanOrEqual(PULL_ART_HEIGHT);
    expect(toFillHeight(REFRESH_THRESHOLD + 30)).toBe(full);
  });
});

describe('toCardGap', () => {
  it('opens the gap under the indicator as it is pulled', () => {
    expect(toCardGap(0)).toBe(0);
    expect(toCardGap(REFRESH_THRESHOLD)).toBeGreaterThan(toCardGap(REFRESH_THRESHOLD / 2));
  });
});

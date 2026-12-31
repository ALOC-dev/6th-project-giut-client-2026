import type { ComponentRef } from 'react';
import type { View } from 'react-native';

import { guideTargetRef, MEASURE_TIMEOUT_MS, measureGuideTarget } from '../guideTargets';

type Measure = (x: number, y: number, width: number, height: number) => void;
const node = (measure: (callback: Measure) => void) =>
  ({ measureInWindow: measure }) as unknown as ComponentRef<typeof View>;

afterEach(() => {
  guideTargetRef('home.deadline')(null);
  jest.useRealTimers();
});

describe('measureGuideTarget', () => {
  it('returns where the target is on screen', async () => {
    guideTargetRef('home.deadline')(node((callback) => callback(0, 113, 390, 294)));

    await expect(measureGuideTarget('home.deadline')).resolves.toEqual({
      x: 0,
      y: 113,
      width: 390,
      height: 294,
    });
  });

  it('gives up when the target is missing, empty, or never answers', async () => {
    await expect(measureGuideTarget('home.deadline')).resolves.toBeNull();

    guideTargetRef('home.deadline')(node((callback) => callback(0, 0, 0, 0)));
    await expect(measureGuideTarget('home.deadline')).resolves.toBeNull();

    jest.useFakeTimers();
    guideTargetRef('home.deadline')(node(() => undefined));
    const result = measureGuideTarget('home.deadline');
    jest.advanceTimersByTime(MEASURE_TIMEOUT_MS);
    await expect(result).resolves.toBeNull();
  });
});

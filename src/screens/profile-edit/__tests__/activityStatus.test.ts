import { color } from '@/theme';

import { getActivityStatusOption, type ActivityStatus } from '../activityStatus';

describe('getActivityStatusOption', () => {
  it('returns the matching option for a known code', () => {
    expect(getActivityStatusOption('RESTING').label).toBe('쉬는 중');
  });

  it.each([null, undefined, 'UNKNOWN' as ActivityStatus])(
    'shows a gray "프로필 작성 중" when the status is %p',
    (status) => {
      expect(getActivityStatusOption(status)).toEqual({
        label: '프로필 작성 중',
        dotColor: color.textMuted,
      });
    },
  );
});

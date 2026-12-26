import RCTLog from 'react-native/Libraries/Utilities/RCTLog';

import { installDevWarningFilter, isIgnoredDevWarning } from '../devWarningFilter';

jest.mock('react-native/Libraries/Utilities/RCTLog', () => ({
  __esModule: true,
  default: { setWarningHandler: jest.fn() },
}));

const SHADOW_WARNING =
  '(ADVICE) View #1588 of type RCTViewComponentView has a shadow set but cannot calculate shadow efficiently.';

describe('devWarningFilter', () => {
  it('그림자 성능 조언 경고만 걸러낸다', () => {
    expect(isIgnoredDevWarning(SHADOW_WARNING)).toBe(true);
    expect(isIgnoredDevWarning('다른 경고')).toBe(false);
    expect(isIgnoredDevWarning(undefined)).toBe(false);
  });

  it('console.warn과 네이티브 경고 경로 모두에서 걸러낸 경고는 출력하지 않는다', () => {
    const original = console.warn;
    const spy = jest.fn();
    console.warn = spy;

    try {
      installDevWarningFilter();
      const nativeHandler = jest.mocked(RCTLog.setWarningHandler).mock.calls[0][0]!;

      console.warn(SHADOW_WARNING);
      nativeHandler(SHADOW_WARNING);
      console.warn('다른 경고', 1);
      nativeHandler('네이티브 경고');
    } finally {
      console.warn = original;
    }

    expect(spy.mock.calls).toEqual([['다른 경고', 1], ['네이티브 경고']]);
  });
});

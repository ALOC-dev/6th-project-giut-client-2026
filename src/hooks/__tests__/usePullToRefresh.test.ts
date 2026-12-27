import { act, renderHook } from '@testing-library/react-native';

import { usePullToRefresh } from '../usePullToRefresh';

const ok = () => Promise.resolve({ isError: false });

describe('usePullToRefresh', () => {
  it('reloads everything and stops spinning when all are done', async () => {
    let finishSlow: (value: { isError: boolean }) => void = () => {};
    const fast = jest.fn(ok);
    const slow = jest.fn(
      () => new Promise<{ isError: boolean }>((resolve) => (finishSlow = resolve)),
    );
    const onFail = jest.fn();
    const { result } = await renderHook(() => usePullToRefresh([fast, slow], onFail));

    await act(async () => result.current.onRefresh());
    expect(fast).toHaveBeenCalledTimes(1);
    expect(slow).toHaveBeenCalledTimes(1);
    // 느린 요청이 끝날 때까지 로딩 표시를 유지해요
    expect(result.current.refreshing).toBe(true);

    await act(async () => finishSlow({ isError: false }));
    expect(result.current.refreshing).toBe(false);
    expect(onFail).not.toHaveBeenCalled();
  });

  it('tells once when any of them fails', async () => {
    const onFail = jest.fn();
    const { result } = await renderHook(() =>
      usePullToRefresh(
        [() => Promise.resolve({ isError: true }), () => Promise.reject(new Error('network')), ok],
        onFail,
      ),
    );

    await act(async () => result.current.onRefresh());

    expect(onFail).toHaveBeenCalledTimes(1);
    expect(result.current.refreshing).toBe(false);
  });

  it('does not send again while refreshing', async () => {
    let finish: (value: { isError: boolean }) => void = () => {};
    const refetch = jest.fn(
      () => new Promise<{ isError: boolean }>((resolve) => (finish = resolve)),
    );
    const { result } = await renderHook(() => usePullToRefresh([refetch], jest.fn()));

    await act(async () => {
      result.current.onRefresh();
      result.current.onRefresh();
    });
    expect(refetch).toHaveBeenCalledTimes(1);

    await act(async () => finish({ isError: false }));
    await act(async () => result.current.onRefresh());
    expect(refetch).toHaveBeenCalledTimes(2);
  });
});

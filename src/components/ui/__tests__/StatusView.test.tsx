import { fireEvent, render } from '@testing-library/react-native';

import { ErrorView, LoadingView } from '@/components/ui/StatusView';

describe('LoadingView', () => {
  it('shows a progress indicator with a label', async () => {
    const { getByLabelText } = await render(
      <LoadingView accessibilityLabel="프로필 불러오는 중" />,
    );

    expect(getByLabelText('프로필 불러오는 중')).toBeTruthy();
  });
});

describe('section variant', () => {
  it('renders the same content inside a section', async () => {
    const onRetry = jest.fn();
    const { getByLabelText, getByRole } = await render(
      <>
        <LoadingView variant="section" accessibilityLabel="구역 불러오는 중" />
        <ErrorView variant="section" onRetry={onRetry} />
      </>,
    );

    expect(getByLabelText('구역 불러오는 중')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: '다시 불러오기' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorView', () => {
  it('shows the default copy', async () => {
    const { getByText } = await render(<ErrorView onRetry={jest.fn()} />);

    expect(getByText('정보를 불러오지 못했어요')).toBeTruthy();
    expect(getByText('잠시 후 다시 시도해 주세요.')).toBeTruthy();
  });

  it('shows custom copy and calls onRetry', async () => {
    const onRetry = jest.fn();
    const { getByText, getByRole } = await render(
      <ErrorView
        title="프로필을 불러오지 못했어요"
        body="연결을 확인해 주세요."
        onRetry={onRetry}
      />,
    );

    expect(getByText('프로필을 불러오지 못했어요')).toBeTruthy();
    expect(getByText('연결을 확인해 주세요.')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: '다시 불러오기' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('hides the retry button when there is nothing to retry', async () => {
    const { getByText, queryByRole } = await render(
      <ErrorView title="존재하지 않는 프로필이에요" body="삭제됐거나 볼 수 없는 프로필이에요." />,
    );

    expect(getByText('존재하지 않는 프로필이에요')).toBeTruthy();
    expect(queryByRole('button')).toBeNull();
  });
});

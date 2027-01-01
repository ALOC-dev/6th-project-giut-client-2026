import { act, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import ActivityHistoryModifyRoute from '../modify/[id]';

const mockBack = jest.fn();
let mockParams: Record<string, string> = { id: '1' };
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));

const history = {
  id: 1,
  category: 'CLUB',
  categoryName: '동아리',
  title: 'ALOC',
  organization: '학교',
  startMonth: '2024-03',
  endMonth: '2025-02',
};
let mockHistories: {
  data?: (typeof history)[];
  isFetchedAfterMount: boolean;
  isError: boolean;
  refetch: jest.Mock;
};
const mockUpdate = jest.fn();
const mockDelete = jest.fn();
jest.mock('@/api/activity-history', () => ({
  useMyActivityHistories: () => mockHistories,
  useUpdateActivityHistory: () => ({ mutateAsync: mockUpdate }),
  useDeleteActivityHistory: () => ({ mutateAsync: mockDelete }),
}));
jest.mock('@/components/ui', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    LoadingView: () => <MockText>loading</MockText>,
    ErrorView: ({ title }: { title: string }) => <MockText>{title}</MockText>,
    StatusScreen: ({ children }: { children: unknown }) => children,
  };
});
// 화면 자체는 따로 테스트해서, 여기서는 무엇을 넘기는지만 봐요
let mockScreenProps: {
  title: string;
  initialForm: unknown;
  onSubmit: (request: unknown) => Promise<void>;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
};
jest.mock('@/screens/activity-history-form', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    toActivityHistoryForm: (item: { title: string }) => ({ title: item.title }),
    ActivityHistoryFormScreen: (props: typeof mockScreenProps) => {
      mockScreenProps = props;
      return <MockText>form</MockText>;
    },
  };
});

const notFound = Object.assign(new Error('not found'), {
  isAxiosError: true,
  response: { status: 404, data: {} },
});
const request = { ...history, title: 'ALOC 2기' };

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: '1' };
  mockHistories = {
    data: [history],
    isFetchedAfterMount: true,
    isError: false,
    refetch: jest.fn(),
  };
});

describe('ActivityHistoryModifyRoute', () => {
  it('waits for a fresh list before filling the form', async () => {
    mockHistories = { ...mockHistories, isFetchedAfterMount: false };
    const { getByText } = await render(<ActivityHistoryModifyRoute />);

    expect(getByText('loading')).toBeTruthy();
  });

  it('fills the form with the saved history', async () => {
    const { getByText } = await render(<ActivityHistoryModifyRoute />);

    expect(getByText('form')).toBeTruthy();
    expect(mockScreenProps).toMatchObject({
      title: '활동 이력 수정',
      initialForm: { title: 'ALOC' },
    });
  });

  it('tells when the history does not exist', async () => {
    mockParams = { id: '99' };
    const { getByText } = await render(<ActivityHistoryModifyRoute />);

    expect(getByText('존재하지 않는 활동 이력이에요')).toBeTruthy();
  });

  it('modifies through the api and passes other failures to the screen', async () => {
    await render(<ActivityHistoryModifyRoute />);

    mockUpdate.mockResolvedValueOnce(request);
    await act(() => mockScreenProps.onSubmit(request));
    expect(mockUpdate).toHaveBeenCalledWith({ activityHistoryId: 1, request });

    mockUpdate.mockRejectedValueOnce(new Error('network'));
    await expect(mockScreenProps.onSubmit(request)).rejects.toThrow('network');
  });

  it('keeps the form while closing after modifying, even if refreshing the list fails', async () => {
    const screen = await render(<ActivityHistoryModifyRoute />);
    mockUpdate.mockResolvedValueOnce(request);
    await act(() => mockScreenProps.onSubmit(request));

    mockHistories = { ...mockHistories, isError: true };
    await screen.rerender(<ActivityHistoryModifyRoute />);

    expect(screen.getByText('form')).toBeTruthy();
  });

  it('tells and closes when the history was already deleted while modifying', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const screen = await render(<ActivityHistoryModifyRoute />);
    mockUpdate.mockRejectedValueOnce(notFound);

    // 실패로 넘기지 않아서 화면이 확인 창 없이 닫혀요
    await act(() => mockScreenProps.onSubmit(request));
    expect(alert).toHaveBeenCalledWith('이미 삭제된 활동 이력이에요', '목록을 새로 불러올게요');

    // 목록을 새로 받아 항목이 빠져도 닫힐 때까지 폼을 그대로 둬요
    mockHistories = { ...mockHistories, data: [] };
    await screen.rerender(<ActivityHistoryModifyRoute />);
    expect(screen.getByText('form')).toBeTruthy();
    alert.mockRestore();
  });

  it('deletes, and treats an already deleted history as deleted', async () => {
    await render(<ActivityHistoryModifyRoute />);

    mockDelete.mockResolvedValueOnce(undefined);
    await act(() => mockScreenProps.onDelete());
    expect(mockDelete).toHaveBeenCalledWith(1);

    mockDelete.mockRejectedValueOnce(notFound);
    await act(() => mockScreenProps.onDelete());

    mockDelete.mockRejectedValueOnce(new Error('network'));
    await act(() => expect(mockScreenProps.onDelete()).rejects.toThrow('network'));

    mockScreenProps.onDeleted();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the form while closing after deleting', async () => {
    const screen = await render(<ActivityHistoryModifyRoute />);
    mockDelete.mockResolvedValueOnce(undefined);
    await act(() => mockScreenProps.onDelete());

    mockHistories = { ...mockHistories, data: [] };
    await screen.rerender(<ActivityHistoryModifyRoute />);

    expect(screen.getByText('form')).toBeTruthy();
  });
});

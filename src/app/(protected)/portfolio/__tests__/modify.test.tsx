import { act, render } from '@testing-library/react-native';

import PortfolioModifyRoute from '../modify/[id]';

const mockUpdatePortfolio = jest.fn();
const mockDeletePortfolio = jest.fn();
const mockDismissTo = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = { id: '7' };
let mockPortfolios: Record<string, unknown>;
jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    canGoBack: () => true,
    replace: jest.fn(),
    dismissTo: (href: string) => mockDismissTo(href),
  },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/api/portfolio', () => ({
  useMyPortfolioItems: () => mockPortfolios,
  useUpdatePortfolioItem: () => ({ mutateAsync: mockUpdatePortfolio }),
  useDeletePortfolioItem: () => ({ mutateAsync: mockDeletePortfolio }),
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({
    data: { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] },
  }),
  useSkillTags: () => ({ data: [] }),
}));
jest.mock('@/api/upload', () => ({ uploadImage: jest.fn() }));
jest.mock('@/components/ui', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    LoadingView: () => <MockText>loading</MockText>,
    ErrorView: () => <MockText>error</MockText>,
    StatusScreen: ({ children }: { children: unknown }) => children,
  };
});
jest.mock('@/screens/portfolio-detail', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return { PortfolioNotFoundScreen: () => <MockText>not found</MockText> };
});
// 화면 자체는 따로 테스트해서, 여기서는 무엇을 넘기는지만 봐요
let mockScreenProps: {
  initialForm: { title: string };
  onSubmit: (request: unknown) => Promise<void>;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
};
jest.mock('@/screens/portfolio-form', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    toPortfolioForm: (item: { title: string }) => ({ title: item.title }),
    PortfolioFormScreen: (props: typeof mockScreenProps) => {
      mockScreenProps = props;
      return <MockText>form</MockText>;
    },
  };
});

const item = (id: number, title: string) => ({ id, title });

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: '7' };
});

describe('PortfolioModifyRoute', () => {
  it('waits for a fresh list even when an old one is saved', async () => {
    // 오래된 값으로 전체를 덮어쓰지 않으려고, 새로 받기 전에는 폼을 열지 않아요
    mockPortfolios = { data: [item(7, '예전 제목')], isFetchedAfterMount: false, isError: false };
    const screen = await render(<PortfolioModifyRoute />);

    expect(screen.getByText('loading')).toBeTruthy();
    expect(screen.queryByText('form')).toBeNull();
  });

  it('does not open the form with the saved list when getting a fresh one fails', async () => {
    mockPortfolios = {
      data: [item(7, '예전 제목')],
      isFetchedAfterMount: true,
      isError: true,
      refetch: jest.fn(),
    };
    const screen = await render(<PortfolioModifyRoute />);

    expect(screen.getByText('error')).toBeTruthy();
  });

  it('fills the form with the portfolio from the fresh list and sends the change for it', async () => {
    mockPortfolios = {
      data: [item(3, '다른 것'), item(7, '기웃')],
      isFetchedAfterMount: true,
      isError: false,
    };
    await render(<PortfolioModifyRoute />);

    expect(mockScreenProps.initialForm).toEqual({ title: '기웃' });
    await mockScreenProps.onSubmit({ title: '기웃 앱' });
    expect(mockUpdatePortfolio).toHaveBeenCalledWith({
      portfolioItemId: 7,
      request: { title: '기웃 앱' },
    });
  });

  it('shows not found when the portfolio is not in my list', async () => {
    mockPortfolios = { data: [item(3, '다른 것')], isFetchedAfterMount: true, isError: false };
    const screen = await render(<PortfolioModifyRoute />);

    expect(screen.getByText('not found')).toBeTruthy();
  });

  it('keeps the form while closing after the deleted portfolio leaves the list', async () => {
    mockPortfolios = { data: [item(7, '기웃')], isFetchedAfterMount: true, isError: false };
    // 삭제에 성공하면 목록에서 바로 빠져요 (실제로는 삭제 훅이 저장된 목록을 바꿔요)
    mockDeletePortfolio.mockImplementation(async () => {
      mockPortfolios = { data: [], isFetchedAfterMount: true, isError: false };
    });
    const screen = await render(<PortfolioModifyRoute />);

    await act(() => mockScreenProps.onDelete());
    await screen.rerender(<PortfolioModifyRoute />);

    expect(mockDeletePortfolio).toHaveBeenCalledWith(7);
    expect(screen.getByText('form')).toBeTruthy();
    expect(screen.queryByText('not found')).toBeNull();

    // 수정 화면과 상세 화면을 함께 닫고 마이페이지로 가요
    mockScreenProps.onDeleted();
    expect(mockDismissTo).toHaveBeenCalledWith('/my');
  });

  it('passes a failed delete through so the screen can say so', async () => {
    mockPortfolios = { data: [item(7, '기웃')], isFetchedAfterMount: true, isError: false };
    const error = new Error('500');
    mockDeletePortfolio.mockRejectedValue(error);
    await render(<PortfolioModifyRoute />);

    await expect(mockScreenProps.onDelete()).rejects.toBe(error);
  });

  it('goes back to the portfolio edit screen after deleting when opened from there', async () => {
    mockParams = { id: '7', from: 'edit' };
    mockPortfolios = { data: [item(7, '기웃')], isFetchedAfterMount: true, isError: false };
    await render(<PortfolioModifyRoute />);

    mockScreenProps.onDeleted();

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).not.toHaveBeenCalled();
  });
});

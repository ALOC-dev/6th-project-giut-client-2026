import { render } from '@testing-library/react-native';

import { useMyPortfolioItems } from '@/api/portfolio';

import PortfolioEditRoute from '../edit';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/api/portfolio', () => ({
  useMyPortfolioItems: jest.fn(),
  useSavePortfolioShowcase: () => ({ mutateAsync: jest.fn() }),
}));
// 화면 자체는 따로 테스트해서, 여기서는 어떤 목록으로 열렸는지만 봐요
jest.mock('@/screens/portfolio-edit', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    PortfolioEditScreen: ({ items }: { items: { title: string }[] }) => (
      <MockText>{`편집: ${items.map((item) => item.title).join(', ')}`}</MockText>
    ),
  };
});
jest.mock('@/components/ui', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    LoadingView: () => <MockText>로딩</MockText>,
    ErrorView: ({ title }: { title: string }) => <MockText>{title}</MockText>,
  };
});

const mockedUseMyPortfolioItems = useMyPortfolioItems as jest.Mock;

function query(state: {
  data?: { title: string }[];
  isError?: boolean;
  isFetchedAfterMount: boolean;
}) {
  mockedUseMyPortfolioItems.mockReturnValue({ isError: false, refetch: jest.fn(), ...state });
}

describe('PortfolioEditRoute', () => {
  it('waits for a fresh list even when an old one is stored', async () => {
    query({ data: [{ title: '오래된 목록' }], isFetchedAfterMount: false });

    const { getByText, queryByText } = await render(<PortfolioEditRoute />);

    expect(getByText('로딩')).toBeTruthy();
    expect(queryByText(/편집/)).toBeNull();
  });

  it('opens the editor with the list loaded after opening', async () => {
    query({ data: [{ title: '새 목록' }], isFetchedAfterMount: true });

    const { getByText } = await render(<PortfolioEditRoute />);

    expect(getByText('편집: 새 목록')).toBeTruthy();
  });

  it('does not edit the stored list when loading it again fails', async () => {
    query({ data: [{ title: '오래된 목록' }], isError: true, isFetchedAfterMount: true });

    const { getByText, queryByText } = await render(<PortfolioEditRoute />);

    expect(getByText('포트폴리오를 불러오지 못했어요')).toBeTruthy();
    expect(queryByText(/편집/)).toBeNull();
  });
});

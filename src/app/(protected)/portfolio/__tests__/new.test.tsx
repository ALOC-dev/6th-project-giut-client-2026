import { render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { PortfolioOrderError } from '@/api/portfolio';

import PortfolioNewRoute from '../new';

const mockCreatePortfolio = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
}));
jest.mock('@/api/portfolio', () => {
  const actual = jest.requireActual('@/api/portfolio/portfolioQueries');
  return {
    PortfolioOrderError: actual.PortfolioOrderError,
    useCreatePortfolioItem: () => ({ mutateAsync: mockCreatePortfolio }),
  };
});
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({
    data: { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] },
  }),
  useSkillTags: () => ({ data: [] }),
  useCreateSkillTag: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@/api/upload', () => ({ uploadImage: jest.fn() }));
jest.mock('@/components/ui', () => ({ LoadingView: () => null, ErrorView: () => null }));
// 화면 자체는 따로 테스트해서, 여기서는 등록 요청을 어떻게 넘기는지만 봐요
let mockOnSubmit: (request: unknown) => Promise<void>;
jest.mock('@/screens/portfolio-form', () => ({
  PortfolioFormScreen: ({ onSubmit }: { onSubmit: (request: unknown) => Promise<void> }) => {
    mockOnSubmit = onSubmit;
    return null;
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('PortfolioNewRoute', () => {
  it('treats a created portfolio as done even when its order could not be adjusted', async () => {
    mockCreatePortfolio.mockRejectedValue(
      new PortfolioOrderError({ id: 99 } as never, new Error('500')),
    );
    await render(<PortfolioNewRoute />);

    // 실패로 던지지 않아서 화면이 닫히고, 다시 눌러 두 번 등록되지 않아요
    await expect(mockOnSubmit({})).resolves.toBeUndefined();
    expect(Alert.alert).toHaveBeenCalledWith(
      '포트폴리오를 등록했어요',
      '대표 포트폴리오 아래로 순서를 옮기지 못했어요. 포트폴리오 편집에서 확인해 주세요',
    );
  });

  it('passes other failures through so the screen can ask to try again', async () => {
    const error = new Error('400');
    mockCreatePortfolio.mockRejectedValue(error);
    await render(<PortfolioNewRoute />);

    await expect(mockOnSubmit({})).rejects.toBe(error);
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});

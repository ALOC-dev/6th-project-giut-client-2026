import { render } from '@testing-library/react-native';

import ActivityHistoryNewRoute from '../new';

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    canGoBack: () => mockCanGoBack,
    replace: (href: string) => mockReplace(href),
  },
}));
const mockCreate = jest.fn();
jest.mock('@/api/activity-history', () => ({
  useCreateActivityHistory: () => ({ mutateAsync: mockCreate }),
}));
// 화면 자체는 따로 테스트해서, 여기서는 무엇을 넘기는지만 봐요
let mockScreenProps: {
  title: string;
  submitLabel: string;
  onSubmit: (request: unknown) => Promise<void>;
  onDone: () => void;
};
jest.mock('@/screens/activity-history-form', () => ({
  ActivityHistoryFormScreen: (props: typeof mockScreenProps) => {
    mockScreenProps = props;
    return null;
  },
}));

const request = {
  category: 'CLUB',
  title: 'ALOC',
  organization: '학교',
  startMonth: '2025-03',
  endMonth: '2025-06',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockCanGoBack = true;
});

describe('ActivityHistoryNewRoute', () => {
  it('adds through the api', async () => {
    mockCreate.mockResolvedValue({ ...request, id: 1, categoryName: '동아리' });
    await render(<ActivityHistoryNewRoute />);

    expect(mockScreenProps).toMatchObject({ title: '활동 이력 추가', submitLabel: '추가하기' });
    await mockScreenProps.onSubmit(request);

    expect(mockCreate).toHaveBeenCalledWith(request);
  });

  it('passes a failure to the screen', async () => {
    mockCreate.mockRejectedValue(new Error('network'));
    await render(<ActivityHistoryNewRoute />);

    await expect(mockScreenProps.onSubmit(request)).rejects.toThrow('network');
  });

  it('goes back when done, or to my page when there is nothing to go back to', async () => {
    await render(<ActivityHistoryNewRoute />);

    mockScreenProps.onDone();
    expect(mockBack).toHaveBeenCalledTimes(1);

    mockCanGoBack = false;
    mockScreenProps.onDone();
    expect(mockReplace).toHaveBeenCalledWith('/my');
  });
});

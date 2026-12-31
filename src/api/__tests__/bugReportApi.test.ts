import { sendBugReport } from '../bugReportApi';
import { apiClient } from '../client';

jest.mock('../client', () => ({ apiClient: { post: jest.fn() } }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.2.3' } },
}));
const mockDevice: Record<string, string | null> = {};
jest.mock('expo-device', () => ({
  get modelName() {
    return mockDevice.modelName;
  },
  get osName() {
    return mockDevice.osName;
  },
  get osVersion() {
    return mockDevice.osVersion;
  },
}));

const mockedPost = jest.mocked(apiClient.post);

beforeEach(() => {
  jest.clearAllMocks();
  mockedPost.mockResolvedValue({ data: {} });
  Object.assign(mockDevice, { modelName: 'iPhone 15 Pro', osName: 'iOS', osVersion: '19.1' });
});

describe('sendBugReport', () => {
  it('내용과 함께 앱 버전, 기기 정보를 보내요', async () => {
    await sendBugReport('앱이 꺼져요');
    expect(mockedPost).toHaveBeenCalledWith('/api/bug-reports', {
      content: '앱이 꺼져요',
      appVersion: '1.2.3',
      device: 'iPhone 15 Pro, iOS 19.1',
    });
  });

  it('기기 정보를 알 수 없으면 빼고 보내요', async () => {
    Object.assign(mockDevice, { modelName: null, osName: null, osVersion: null });
    await sendBugReport('앱이 꺼져요');
    expect(mockedPost).toHaveBeenCalledWith(
      '/api/bug-reports',
      expect.objectContaining({ content: '앱이 꺼져요', device: undefined }),
    );
  });

  it('기기 이름이 길어도 서버가 받는 100자까지만 보내요', async () => {
    mockDevice.modelName = 'a'.repeat(150);
    await sendBugReport('앱이 꺼져요');
    expect(mockedPost.mock.calls[0][1]).toMatchObject({ device: 'a'.repeat(100) });
  });
});

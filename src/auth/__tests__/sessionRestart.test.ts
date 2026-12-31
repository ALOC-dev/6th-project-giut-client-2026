// 앱을 껐다 켜도 로그인이 유지되는지, 서버와 기기 저장소를 흉내 내서 처음부터 끝까지 확인해요
const mockStored = new Map<string, string>();
let mockWriteFails = false;
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStored.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    if (mockWriteFails) throw new Error('SecureStore failed');
    mockStored.set(key, value);
  },
  deleteItemAsync: async (key: string) => void mockStored.delete(key),
}));
jest.mock('@react-native-seoul/kakao-login', () => ({ login: jest.fn() }));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));

// 서버처럼 갱신할 때마다 새 리프레시 토큰을 줘요
// 바로 전 토큰은 5분 안(mockInGracePeriod)에만 받고, 그 뒤에는 거절해요
let mockValidRefreshToken = '';
let mockPreviousRefreshToken = '';
let mockInGracePeriod = false;
let mockIssued = 0;
const mockPost = async (_path: string, body: { refreshToken: string }) => {
  const accepted =
    body.refreshToken === mockValidRefreshToken ||
    (mockInGracePeriod && body.refreshToken === mockPreviousRefreshToken);
  if (!accepted) {
    throw { isAxiosError: true, response: { status: 401 } };
  }
  mockIssued += 1;
  mockPreviousRefreshToken = body.refreshToken;
  mockValidRefreshToken = `refresh-${mockIssued}`;
  return { data: { accessToken: `access-${mockIssued}`, refreshToken: mockValidRefreshToken } };
};
jest.mock('axios', () => ({
  ...jest.requireActual('axios'),
  create: () => ({ post: mockPost }),
}));

// 메모리에 있던 것은 사라지고 기기 저장소만 남아요
function restartApp() {
  jest.resetModules();
  return {
    auth: jest.requireActual<typeof import('../authApi')>('../authApi'),
    storage: jest.requireActual<typeof import('../tokenStorage')>('../tokenStorage'),
  };
}

beforeEach(async () => {
  mockStored.clear();
  mockWriteFails = false;
  mockInGracePeriod = false;
  mockIssued = 0;
  mockValidRefreshToken = 'refresh-login';
  await restartApp().storage.saveAuthTokens({
    accessToken: 'access-login',
    refreshToken: 'refresh-login',
  });
});

it('앱을 여러 번 다시 켜도 로그인이 유지돼요', async () => {
  for (const count of [1, 2, 3]) {
    const { auth, storage } = restartApp();
    await expect(auth.restoreAuthSession()).resolves.toBe('authenticated');
    await expect(storage.getAccessToken()).resolves.toBe(`access-${count}`);
  }
});

it('새 토큰을 저장하지 못해도, 5분 안에 다시 시도하면 로그인이 이어져요', async () => {
  const { auth, storage } = restartApp();
  mockWriteFails = true;
  await expect(auth.restoreAuthSession()).resolves.toBe('storage-unavailable');
  await expect(storage.getRefreshToken()).resolves.toBe('refresh-login');

  mockWriteFails = false;
  mockInGracePeriod = true;
  await expect(auth.restoreAuthSession()).resolves.toBe('authenticated');

  // 이제 새 토큰이 저장돼서, 5분이 지난 뒤에 다시 켜도 유지돼요
  mockInGracePeriod = false;
  await expect(restartApp().auth.restoreAuthSession()).resolves.toBe('authenticated');
});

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

// 서버처럼 갱신할 때마다 새 리프레시 토큰을 주고, 전에 쓴 토큰은 거절해요 (5분 유예가 끝난 상황)
let mockValidRefreshToken = '';
let mockIssued = 0;
const mockPost = async (_path: string, body: { refreshToken: string }) => {
  if (body.refreshToken !== mockValidRefreshToken) {
    throw { isAxiosError: true, response: { status: 401 } };
  }
  mockIssued += 1;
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

// 저장 실패를 흉내 낼 때 나오는 개발용 경고는 가려요
const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
afterAll(() => warnSpy.mockRestore());

beforeEach(async () => {
  mockStored.clear();
  mockWriteFails = false;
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

it('저장에 계속 실패해도 앱을 쓰는 동안 로그인이 이어지고, 저장되면 다시 켜도 유지돼요', async () => {
  const { auth, storage } = restartApp();
  // 클라이언트가 액세스 토큰이 만료됐을 때 하는 갱신과 같아요
  const refresh = async () => {
    const refreshToken = await storage.getRefreshToken();
    const tokens = await auth.requestTokenRefreshOnce(refreshToken ?? '');
    await storage.saveRefreshedTokens(tokens, storage.getAuthSessionVersion());
  };

  mockWriteFails = true;
  await expect(auth.restoreAuthSession()).resolves.toBe('authenticated');
  // 서버는 전 토큰을 바로 거절하지만, 메모리에 든 새 토큰으로 갱신해서 끊기지 않아요
  await refresh();
  await refresh();
  await expect(storage.getAccessToken()).resolves.toBe('access-3');

  mockWriteFails = false;
  await refresh();
  await expect(restartApp().auth.restoreAuthSession()).resolves.toBe('authenticated');
});

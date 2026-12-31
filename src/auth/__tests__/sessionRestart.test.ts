// 앱을 껐다 켜도 로그인이 유지되는지, 서버와 기기 저장소를 흉내 내서 처음부터 끝까지 확인해요
const mockStored = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStored.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStored.set(key, value),
  deleteItemAsync: async (key: string) => void mockStored.delete(key),
}));
jest.mock('@react-native-seoul/kakao-login', () => ({ login: jest.fn() }));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));

// 서버처럼 갱신할 때마다 새 리프레시 토큰을 주고, 전에 쓴 토큰은 거절해요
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

it('앱을 여러 번 다시 켜도 로그인이 유지돼요', async () => {
  mockValidRefreshToken = 'refresh-login';
  await restartApp().storage.saveAuthTokens({
    accessToken: 'access-login',
    refreshToken: 'refresh-login',
  });

  for (const count of [1, 2, 3]) {
    const { auth, storage } = restartApp();
    await expect(auth.restoreAuthSession()).resolves.toBe('authenticated');
    await expect(storage.getAccessToken()).resolves.toBe(`access-${count}`);
  }
});

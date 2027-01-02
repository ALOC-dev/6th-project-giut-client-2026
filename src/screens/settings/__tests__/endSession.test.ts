import { clearAuthTokens } from '@/auth';
import { setAppIconBadge } from '@/push';
import { clearRecentSearches } from '@/screens/search/recentSearches';
import { getPendingLink, setPendingLink } from '@/utils/pendingLink';

import { endSession } from '../endSession';

jest.mock('@/auth', () => ({ clearAuthTokens: jest.fn() }));
jest.mock('@/push', () => ({ setAppIconBadge: jest.fn() }));
jest.mock('@/screens/search/recentSearches', () => ({ clearRecentSearches: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(clearAuthTokens).mockResolvedValue(undefined);
  jest.mocked(clearRecentSearches).mockResolvedValue(undefined);
  setPendingLink({ kind: 'profileShare', token: 'abc' });
});

describe('endSession', () => {
  it('로그인 정보, 최근 검색어, 이어서 열 링크, 앱 아이콘의 숫자를 지워요', async () => {
    await endSession();
    expect(clearAuthTokens).toHaveBeenCalledTimes(1);
    expect(clearRecentSearches).toHaveBeenCalledTimes(1);
    expect(getPendingLink()).toBeNull();
    expect(setAppIconBadge).toHaveBeenCalledWith(0);
  });

  it('최근 검색어를 못 지워도 이어가요', async () => {
    jest.mocked(clearRecentSearches).mockRejectedValue(new Error('storage'));
    await expect(endSession()).resolves.toBeUndefined();
  });

  it('로그인 정보를 못 지우면 던져요', async () => {
    jest.mocked(clearAuthTokens).mockRejectedValue(new Error('storage'));
    await expect(endSession()).rejects.toThrow('storage');
  });
});

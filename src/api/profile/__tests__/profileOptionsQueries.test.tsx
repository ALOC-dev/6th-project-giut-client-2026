import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getProfileRoles, getSkillTags } from '../profileOptionsApi';
import { profileOptionKeys, useProfileRoles, useSkillTags } from '../profileOptionsQueries';
import type { ProfileRoleList, ProfileTagOption } from '../types';

jest.mock('../profileOptionsApi', () => ({
  getProfileRoles: jest.fn(),
  getSkillTags: jest.fn(),
}));

const mockedGetProfileRoles = getProfileRoles as jest.Mock;
const mockedGetSkillTags = getSkillTags as jest.Mock;

const developmentRoles: ProfileRoleList = {
  primaryRole: 'DEVELOPMENT',
  primaryRoleName: '개발',
  roles: [{ code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' }],
};

const react: ProfileTagOption = {
  id: 3,
  type: 'SKILL',
  name: 'React',
  relatedRoles: [],
};

const queryClients: QueryClient[] = [];

function createWrapper() {
  // 테스트에서는 실패해도 다시 시도하지 않아요
  // gcTime은 훅에서 정한 값을 쓰니, 끝나면 afterEach에서 저장소를 비워 타이머를 정리해요
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useProfileRoles', () => {
  it('loads the detail roles of the given primary role', async () => {
    mockedGetProfileRoles.mockResolvedValue(developmentRoles);
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(() => useProfileRoles('DEVELOPMENT'), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(developmentRoles));
    expect(mockedGetProfileRoles).toHaveBeenCalledWith('DEVELOPMENT');
    expect(queryClient.getQueryData(profileOptionKeys.roles('DEVELOPMENT'))).toEqual(
      developmentRoles,
    );
  });
});

describe('useSkillTags', () => {
  it('loads skill tags', async () => {
    mockedGetSkillTags.mockResolvedValue([react]);
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useSkillTags(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual([react]));
  });

  it('uses stored tags without requesting again when opened later', async () => {
    mockedGetSkillTags.mockResolvedValue([react]);
    const { wrapper } = createWrapper();

    const first = await renderHook(() => useSkillTags(), { wrapper });
    await waitFor(() => expect(first.result.current.data).toEqual([react]));
    await first.unmount();

    // 화면을 닫았다가 다시 열어도 저장된 목록을 바로 쓰고 서버에 다시 묻지 않아요
    const second = await renderHook(() => useSkillTags(), { wrapper });
    expect(second.result.current.data).toEqual([react]);
    expect(second.result.current.isFetching).toBe(false);
    expect(mockedGetSkillTags).toHaveBeenCalledTimes(1);
  });
});

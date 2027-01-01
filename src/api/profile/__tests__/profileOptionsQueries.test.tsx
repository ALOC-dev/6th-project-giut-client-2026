import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getDepartments, getProfileRoles, getSkillTags } from '../profileOptionsApi';
import {
  profileOptionKeys,
  useAllProfileRoles,
  useDepartments,
  useProfileRoles,
  useSkillTags,
} from '../profileOptionsQueries';
import type {
  CollegeDepartments,
  PrimaryRoleCode,
  ProfileRoleList,
  ProfileTagOption,
} from '../types';

jest.mock('../profileOptionsApi', () => ({
  getDepartments: jest.fn(),
  getProfileRoles: jest.fn(),
  getSkillTags: jest.fn(),
}));

const mockedGetProfileRoles = getProfileRoles as jest.Mock;
const mockedGetSkillTags = getSkillTags as jest.Mock;
const mockedGetDepartments = getDepartments as jest.Mock;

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

// 큰 역할 코드마다 세부 역할 하나씩 있는 가짜 응답
function roleListOf(primaryRole: PrimaryRoleCode): ProfileRoleList {
  return {
    primaryRole,
    primaryRoleName: primaryRole,
    roles: [{ code: `${primaryRole}_ROLE`, name: `${primaryRole} 세부 역할` }],
  };
}

describe('useAllProfileRoles', () => {
  it('loads the detail roles of all four primary roles', async () => {
    mockedGetProfileRoles.mockImplementation(async (code: PrimaryRoleCode) => roleListOf(code));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useAllProfileRoles(), { wrapper });

    await waitFor(() =>
      expect(result.current.data).toEqual({
        DEVELOPMENT: roleListOf('DEVELOPMENT').roles,
        DESIGN: roleListOf('DESIGN').roles,
        PLANNING: roleListOf('PLANNING').roles,
        MARKETING: roleListOf('MARKETING').roles,
      }),
    );
    expect(mockedGetProfileRoles).toHaveBeenCalledTimes(4);
  });

  it('has no data when one of them fails, and retries only the failed one', async () => {
    mockedGetProfileRoles.mockImplementation(async (code: PrimaryRoleCode) => {
      if (code === 'DESIGN') throw new Error('server');
      return roleListOf(code);
    });
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useAllProfileRoles(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();

    mockedGetProfileRoles.mockClear();
    mockedGetProfileRoles.mockImplementation(async (code: PrimaryRoleCode) => roleListOf(code));
    await act(async () => result.current.refetch());

    await waitFor(() => expect(result.current.data?.DESIGN).toEqual(roleListOf('DESIGN').roles));
    expect(mockedGetProfileRoles).toHaveBeenCalledTimes(1);
    expect(mockedGetProfileRoles).toHaveBeenCalledWith('DESIGN');
  });

  it('does not request anything while disabled', async () => {
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useAllProfileRoles({ enabled: false }), {
      wrapper,
    });

    expect(result.current.data).toBeUndefined();
    expect(mockedGetProfileRoles).not.toHaveBeenCalled();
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

describe('useDepartments', () => {
  const colleges: CollegeDepartments[] = [
    {
      code: 'ARTIFICIAL_INTELLIGENCE',
      name: '인공지능융합대학',
      departments: [{ code: 'COMPUTER_SCIENCE', name: '컴퓨터과학부' }],
    },
  ];

  it('loads departments grouped by college', async () => {
    mockedGetDepartments.mockResolvedValue(colleges);
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(() => useDepartments(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(colleges));
    expect(queryClient.getQueryData(profileOptionKeys.departments())).toEqual(colleges);
  });

  it('uses stored departments without requesting again when opened later', async () => {
    mockedGetDepartments.mockResolvedValue(colleges);
    const { wrapper } = createWrapper();

    const first = await renderHook(() => useDepartments(), { wrapper });
    await waitFor(() => expect(first.result.current.data).toEqual(colleges));
    await first.unmount();

    const second = await renderHook(() => useDepartments(), { wrapper });
    expect(second.result.current.data).toEqual(colleges);
    expect(second.result.current.isFetching).toBe(false);
    expect(mockedGetDepartments).toHaveBeenCalledTimes(1);
  });
});

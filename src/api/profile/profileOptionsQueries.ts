import {
  queryOptions,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { createSkillTag, getDepartments, getProfileRoles, getSkillTags } from './profileOptionsApi';
import type { CodeName, CollegeDepartments, PrimaryRoleCode, ProfileTagOption } from './types';

// 선택지는 거의 바뀌지 않아서 한 번 받으면 1시간 동안 다시 받지 않아요
// gcTime도 같이 늘려야 화면을 닫았다 열어도 저장소에 남아 있어요 (기본값 5분)
const OPTIONS_CACHE_TIME = 60 * 60 * 1000;

const PRIMARY_ROLE_CODES: PrimaryRoleCode[] = ['DEVELOPMENT', 'DESIGN', 'PLANNING', 'MARKETING'];

// 저장소에서 선택지 데이터를 찾는 이름표
export const profileOptionKeys = {
  all: ['profileOptions'] as const,
  roles: (primaryRole: PrimaryRoleCode) =>
    [...profileOptionKeys.all, 'roles', primaryRole] as const,
  skills: () => [...profileOptionKeys.all, 'skills'] as const,
  departments: () => [...profileOptionKeys.all, 'departments'] as const,
};

// 큰 역할 하나의 세부 역할 조회 설정
// 큰 역할 여러 개를 한 번에 불러올 때(useQueries)도 같은 설정을 쓰려고 따로 빼 뒀어요
export function profileRolesQueryOptions(primaryRole: PrimaryRoleCode) {
  return queryOptions({
    queryKey: profileOptionKeys.roles(primaryRole),
    queryFn: () => getProfileRoles(primaryRole),
    staleTime: OPTIONS_CACHE_TIME,
    gcTime: OPTIONS_CACHE_TIME,
  });
}

// 큰 역할 하나의 세부 역할 목록
export function useProfileRoles(primaryRole: PrimaryRoleCode) {
  return useQuery(profileRolesQueryOptions(primaryRole));
}

// 큰 역할 4개의 세부 역할을 한꺼번에 받아요 (큰 역할마다 요청 하나씩, 동시에 보내요)
// data: 4개가 모두 도착하면 큰 역할 코드별 세부 역할 목록, 하나라도 없으면 undefined
// refetch: 아직 못 받은 큰 역할만 다시 요청해요
export function useAllProfileRoles({ enabled = true }: { enabled?: boolean } = {}) {
  return useQueries({
    queries: PRIMARY_ROLE_CODES.map((code) => ({ ...profileRolesQueryOptions(code), enabled })),
    combine: (results) => {
      const isReady = results.every(({ data }) => data);
      const data = isReady
        ? (Object.fromEntries(
            PRIMARY_ROLE_CODES.map((code, index) => [code, results[index].data?.roles ?? []]),
          ) as Record<PrimaryRoleCode, CodeName[]>)
        : undefined;

      return {
        data,
        isError: results.some(({ isError }) => isError),
        refetch: () => {
          results.forEach((result) => {
            if (!result.data) void result.refetch();
          });
        },
      };
    },
  });
}

// 고를 수 있는 기술 스택 목록
// 직접 입력해서 추가한 기술 스택은 추가 훅에서 이 저장소에 바로 넣어요
export function useSkillTags() {
  return useQuery({
    queryKey: profileOptionKeys.skills(),
    queryFn: getSkillTags,
    staleTime: OPTIONS_CACHE_TIME,
    gcTime: OPTIONS_CACHE_TIME,
  });
}

// 직접 입력한 기술 스택 추가
// 성공하면 서버가 돌려준 태그를 기술 스택 목록 저장소에 바로 넣어서, 다시 받지 않아도 목록에 보여요
export function useCreateSkillTag() {
  const queryClient = useQueryClient();
  const queryKey = profileOptionKeys.skills();

  return useMutation({
    mutationFn: createSkillTag,
    onSuccess: async ({ skill }) => {
      // 추가 전에 출발한 조회가 늦게 도착해서 새 태그가 빠진 목록으로 덮어쓰지 않게 먼저 취소해요
      await queryClient.cancelQueries({ queryKey });

      const tags = queryClient.getQueryData<ProfileTagOption[]>(queryKey);
      // 아직 목록을 못 받았으면 새로 받아요 (새 태그도 들어 있어요)
      if (!tags) {
        void queryClient.invalidateQueries({ queryKey });
        return;
      }
      // 같은 이름이 이미 있으면 서버가 기존 태그를 돌려줘서, 목록에 없을 때만 넣어요
      if (!tags.some(({ id }) => id === skill.id)) {
        queryClient.setQueryData(queryKey, [...tags, skill]);
      }
    },
  });
}

// 단과대별 학과 목록 (프로필 만들기 2단계에서 골라요)
export function useDepartments() {
  return useQuery({
    queryKey: profileOptionKeys.departments(),
    queryFn: getDepartments,
    staleTime: OPTIONS_CACHE_TIME,
    gcTime: OPTIONS_CACHE_TIME,
  });
}

export function useDepartmentNames() {
  return useQuery({
    queryKey: profileOptionKeys.departments(),
    queryFn: getDepartments,
    staleTime: OPTIONS_CACHE_TIME,
    gcTime: OPTIONS_CACHE_TIME,
    select: toDepartmentNames,
  });
}

function toDepartmentNames(colleges: CollegeDepartments[]) {
  const names = colleges.flatMap((college) =>
    college.departments.map((department) => department.name),
  );
  return [...new Set(names)].sort((left, right) => left.localeCompare(right, 'ko'));
}

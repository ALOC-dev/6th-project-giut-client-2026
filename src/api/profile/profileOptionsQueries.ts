import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';

import { getDepartments, getProfileRoles, getSkillTags } from './profileOptionsApi';
import type { CodeName, CollegeDepartments, PrimaryRoleCode } from './types';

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
export function useSkillTags() {
  return useQuery({
    queryKey: profileOptionKeys.skills(),
    queryFn: getSkillTags,
    staleTime: OPTIONS_CACHE_TIME,
    gcTime: OPTIONS_CACHE_TIME,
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

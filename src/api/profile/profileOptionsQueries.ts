import { queryOptions, useQuery } from '@tanstack/react-query';

import { getProfileRoles, getSkillTags } from './profileOptionsApi';
import type { PrimaryRoleCode } from './types';

// 선택지는 거의 바뀌지 않아서 한 번 받으면 1시간 동안 다시 받지 않아요
// gcTime도 같이 늘려야 화면을 닫았다 열어도 저장소에 남아 있어요 (기본값 5분)
const OPTIONS_CACHE_TIME = 60 * 60 * 1000;

// 저장소에서 선택지 데이터를 찾는 이름표
export const profileOptionKeys = {
  all: ['profileOptions'] as const,
  roles: (primaryRole: PrimaryRoleCode) =>
    [...profileOptionKeys.all, 'roles', primaryRole] as const,
  skills: () => [...profileOptionKeys.all, 'skills'] as const,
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

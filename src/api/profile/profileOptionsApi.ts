import { apiClient } from '../client';

import type { DepartmentList, PrimaryRoleCode, ProfileRoleList, ProfileTagList } from './types';

const PROFILE_ROLES_PATH = '/api/profile/roles';
const PROFILE_TAGS_PATH = '/api/profile/tags';
const DEPARTMENTS_PATH = '/api/departments';

// 큰 역할 하나의 세부 역할 목록. primaryRole은 필수라 큰 역할마다 따로 불러요
export async function getProfileRoles(primaryRole: PrimaryRoleCode) {
  const response = await apiClient.get<ProfileRoleList>(PROFILE_ROLES_PATH, {
    params: { primaryRole },
  });
  return response.data;
}

// 고를 수 있는 기술 스택 전체 목록. 화면에서 쓰기 편하게 태그 배열만 돌려줘요
export async function getSkillTags() {
  const response = await apiClient.get<ProfileTagList>(PROFILE_TAGS_PATH, {
    params: { type: 'SKILL' },
  });
  return response.data.tags;
}

// 단과대별 학과 전체 목록. 화면에서 쓰기 편하게 단과대 배열만 돌려줘요
export async function getDepartments() {
  const response = await apiClient.get<DepartmentList>(DEPARTMENTS_PATH);
  return response.data.colleges;
}

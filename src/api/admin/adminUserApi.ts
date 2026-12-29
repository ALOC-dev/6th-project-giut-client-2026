import type { CodeName, DepartmentList } from '@/api/profile/types';

import { adminClient } from './adminClient';

// 학과 목록 (GET /api/departments). 단과대별로 오는 걸 한 줄로 펴요
// 앱과 같은 API지만 관리자 토큰으로 불러요
export async function getAdminDepartments(signal?: AbortSignal): Promise<CodeName[]> {
  const { data } = await adminClient.get<DepartmentList>('/api/departments', { signal });
  return (data.colleges ?? []).flatMap((college) => college.departments ?? []);
}

// 사용자의 학과를 바꿔요. department는 학과 코드예요 (예: COMPUTER_SCIENCE)
export async function changeUserDepartment(userId: number, department: string): Promise<CodeName> {
  const { data } = await adminClient.patch<CodeName>(
    `/api/admin/user-profiles/${userId}/department`,
    { department },
  );
  return data;
}

// 사용자의 학교 인증을 해제해요. 이미 미인증이어도 성공해요
// 계정·프로필·팀은 그대로고, 새로 인증하면 다시 쓸 수 있어요
export async function revokeUniversityVerification(userId: number): Promise<void> {
  await adminClient.delete(`/api/admin/users/${userId}/university-verification`);
}

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  changeUserDepartment,
  getAdminDepartments,
  revokeUniversityVerification,
} from './adminUserApi';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';

export const adminUserKeys = {
  all: [...ADMIN_QUERY_ROOT, 'users'] as const,
  departments: () => [...adminUserKeys.all, 'departments'] as const,
};

export function useAdminDepartments() {
  return useQuery({
    queryKey: adminUserKeys.departments(),
    queryFn: ({ signal }) => getAdminDepartments(signal),
    // 학과 목록은 거의 바뀌지 않아요
    staleTime: 60 * 60 * 1000,
  });
}

export function useChangeUserDepartment() {
  return useMutation({
    mutationFn: ({ userId, department }: { userId: number; department: string }) =>
      changeUserDepartment(userId, department),
  });
}

export function useRevokeUniversityVerification() {
  return useMutation({ mutationFn: revokeUniversityVerification });
}

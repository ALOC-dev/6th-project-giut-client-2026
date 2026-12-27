import { Redirect, Slot } from 'expo-router';

import { useAdminSession } from '@/api/admin';
import { AdminShell } from '@/screens/admin';

// 로그인한 관리자만 들어오는 화면 묶음: 왼쪽 메뉴 + 본문
export default function AdminConsoleLayout() {
  const session = useAdminSession();

  if (session === undefined) return null;
  if (!session) return <Redirect href="/admin/login" />;

  return (
    <AdminShell session={session}>
      <Slot />
    </AdminShell>
  );
}

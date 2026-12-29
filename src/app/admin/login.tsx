import { Redirect } from 'expo-router';

import { useAdminSession } from '@/api/admin';
import { AdminLoginScreen } from '@/screens/admin';

export default function AdminLoginRoute() {
  const session = useAdminSession();

  // 저장소를 읽기 전에는 아무것도 그리지 않아서 로그인 화면이 잠깐 비치지 않아요
  if (session === undefined) return null;
  if (session) return <Redirect href="/admin/contests" />;

  return <AdminLoginScreen />;
}

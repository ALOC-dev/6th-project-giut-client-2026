import { Redirect, Stack } from 'expo-router';
import { Platform } from 'react-native';

// 관리자 화면은 웹에서만 열어요. 앱에서 이 주소로 들어오면 첫 화면으로 보내요
export default function AdminLayout() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false, title: '기웃 관리자' }} />;
}

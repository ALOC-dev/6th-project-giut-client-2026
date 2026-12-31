import { Alert } from 'react-native';

export function confirmLogout(onLogout: () => void) {
  Alert.alert('로그아웃할까요?', '이 계정으로 로그인한 다른 기기에서도 함께 로그아웃돼요.', [
    { text: '취소', style: 'cancel' },
    { text: '로그아웃', style: 'destructive', onPress: onLogout },
  ]);
}

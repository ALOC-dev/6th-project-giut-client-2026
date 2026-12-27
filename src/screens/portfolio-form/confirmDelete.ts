import { Alert, Platform } from 'react-native';

const TITLE = '포트폴리오를 삭제할까요?';
const MESSAGE = '삭제한 포트폴리오는 되돌릴 수 없어요';

// 삭제할지 물어봐요. 삭제를 고르면 onDelete를 불러요
// 웹에서는 Alert가 뜨지 않아서 브라우저 확인 창을 써요
export function confirmDelete(onDelete: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${TITLE}\n${MESSAGE}`)) onDelete();
    return;
  }

  Alert.alert(TITLE, MESSAGE, [
    { text: '취소', style: 'cancel' },
    { text: '삭제', style: 'destructive', onPress: onDelete },
  ]);
}

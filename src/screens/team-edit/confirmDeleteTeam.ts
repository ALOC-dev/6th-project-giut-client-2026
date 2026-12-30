import { Alert, Platform } from 'react-native';

const TITLE = '팀을 삭제할까요?';
const MESSAGE = '삭제하면 되돌릴 수 없고, 대기 중인 지원은 모두 취소돼요.';

// 삭제할지 물어봐요. 삭제를 고르면 onDelete를 불러요 (포트폴리오 삭제와 같은 모양)
// 웹에서는 Alert가 뜨지 않아서 브라우저 확인 창을 써요
export function confirmDeleteTeam(onDelete: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${TITLE}\n${MESSAGE}`)) onDelete();
    return;
  }

  Alert.alert(TITLE, MESSAGE, [
    { text: '취소', style: 'cancel' },
    { text: '삭제', style: 'destructive', onPress: onDelete },
  ]);
}

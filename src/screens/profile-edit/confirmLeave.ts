import { Alert, Platform } from 'react-native';

type ConfirmLeaveText = {
  title: string;
  message: string;
  cancel: string; // 남아 있기 버튼
};

// 프로필 편집 문구
const EDIT_TEXT: ConfirmLeaveText = {
  title: '수정한 내용이 저장되지 않아요',
  message: '이대로 나갈까요?',
  cancel: '계속 편집',
};

// 저장하지 않고 나갈지 물어봐요. 나가기를 고르면 onLeave를 불러요
// 웹에서는 Alert가 뜨지 않아서 브라우저 확인 창을 써요
export function confirmLeave(onLeave: () => void, { title, message, cancel } = EDIT_TEXT) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onLeave();
    return;
  }

  Alert.alert(title, message, [
    { text: cancel, style: 'cancel' },
    { text: '나가기', style: 'destructive', onPress: onLeave },
  ]);
}

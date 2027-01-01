import { Alert, Platform } from 'react-native';

import type { ApplicantDecision } from './types';

type ConfirmTarget =
  | { name: string } // 지원자 이름을 알 때
  | { notice: string }; // 이름을 따로 모를 때. 누구의 지원인지 알 수 있는 알림 제목

const COPY = {
  accepted: {
    named: (name: string) => `${name}님을 팀원으로 받을까요?`,
    title: '이 지원을 수락할까요?',
    message: '수락하면 바로 팀원이 되고, 되돌릴 수 없어요.',
    confirm: '수락',
    style: 'default',
  },
  rejected: {
    named: (name: string) => `${name}님의 지원을 거절할까요?`,
    title: '이 지원을 거절할까요?',
    message: '거절하면 되돌릴 수 없어요.',
    confirm: '거절',
    style: 'destructive',
  },
} as const;

// iOS는 확인창을 겹쳐 띄울 수 있어서, 두 버튼을 함께 눌러도 하나만 뜨게 해요
let isOpen = false;

// 팀장이 지원을 수락하거나 거절하기 전에 물어봐요. 확인하면 onConfirm을 불러요
// 웹에서는 Alert가 뜨지 않아서 브라우저 확인 창을 써요
export function confirmApplicationDecision(
  decision: ApplicantDecision,
  target: ConfirmTarget,
  onConfirm: () => void,
) {
  const copy = COPY[decision];
  const title = 'name' in target ? copy.named(target.name) : copy.title;
  const message = 'name' in target ? copy.message : `${target.notice}\n${copy.message}`;

  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }

  if (isOpen) return;
  isOpen = true;
  const close = () => {
    isOpen = false;
  };

  Alert.alert(
    title,
    message,
    [
      { text: '취소', style: 'cancel', onPress: close },
      {
        text: copy.confirm,
        style: copy.style,
        onPress: () => {
          close();
          onConfirm();
        },
      },
    ],
    { onDismiss: close }, // 안드로이드에서 버튼을 누르지 않고 닫혔을 때
  );
}

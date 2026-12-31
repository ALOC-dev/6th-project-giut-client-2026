import { Alert } from 'react-native';

import { getApiErrorStatus } from '@/api/errors';

const MESSAGE = [
  '프로필, 포트폴리오, 학교 인증 정보가 바로 삭제되고 복구할 수 없어요.',
  "팀, 채팅, 지원 기록은 남고 이름이 '탈퇴한 회원'으로 바뀌어요.",
  '팀장인 팀은 다른 팀원에게 넘어가고, 다른 팀원이 없으면 보관돼요.',
].join('\n\n');

export function confirmWithdraw(onWithdraw: () => void) {
  Alert.alert('정말 탈퇴할까요?', MESSAGE, [
    { text: '취소', style: 'cancel' },
    { text: '탈퇴', style: 'destructive', onPress: onWithdraw },
  ]);
}

function getFailedMessage(error: unknown) {
  switch (getApiErrorStatus(error)) {
    case 409:
      return '팀을 넘겨받을 팀원이 없어요. 팀을 삭제한 뒤 다시 시도해 주세요.';
    case 403:
      return '이미 탈퇴했거나 탈퇴할 수 없는 계정이에요.';
    case null:
      return '인터넷 연결을 확인하고 다시 시도해 주세요.';
    default:
      return '잠시 후 다시 시도해 주세요.';
  }
}

// 왜 안 됐는지 읽어야 해서, 금방 사라지는 토스트 대신 알림창으로 알려요
export function alertWithdrawFailed(error: unknown) {
  Alert.alert('탈퇴하지 못했어요', getFailedMessage(error));
}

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

function getFailedCopy(error: unknown): [title: string, message: string] {
  switch (getApiErrorStatus(error)) {
    // 응답을 못 받았어요. 요청이 안 갔는지, 탈퇴된 뒤 응답만 끊겼는지 앱은 구분할 수 없어요
    // 다시 로그인하라고 하면 탈퇴된 경우 새 회원으로 가입돼서, 다시 시도하라고 안내해요
    case null:
      return [
        '탈퇴됐는지 확인하지 못했어요',
        '이미 탈퇴됐을 수도 있어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
      ];
    case 409:
      return [
        '탈퇴하지 못했어요',
        '팀을 넘겨받을 팀원이 없어요. 팀을 삭제한 뒤 다시 시도해 주세요.',
      ];
    // 응답을 못 받고 다시 시도했을 때 이미 탈퇴된 계정이면 여기로 와요. 로그아웃은 서버가 거절해도 돼요
    case 403:
      return [
        '탈퇴할 수 없는 계정이에요',
        '이미 탈퇴된 계정일 수 있어요. 그렇다면 로그아웃해 주세요.',
      ];
    default:
      return ['탈퇴하지 못했어요', '잠시 후 다시 시도해 주세요.'];
  }
}

// 왜 안 됐는지 읽어야 해서, 금방 사라지는 토스트 대신 알림창으로 알려요
export function alertWithdrawFailed(error: unknown) {
  Alert.alert(...getFailedCopy(error));
}

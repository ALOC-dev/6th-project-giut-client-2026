import { useToast } from '@/components/ui';
import { SettingsScreen } from '@/screens/settings';

export default function SettingsRoute() {
  const toast = useToast();
  // TODO: 푸시 기기 설정, 차단 관리, 문의하기는 다른 이슈에서 연결해요. 그전까지는 준비 중이라고 알려요
  const showComingSoon = () => toast.show('준비 중인 기능이에요.');

  return (
    <SettingsScreen
      onPressPushDevices={showComingSoon}
      onPressBlockedUsers={showComingSoon}
      onPressInquiry={showComingSoon}
      // TODO: 로그아웃, 회원 탈퇴 API 연결
      onPressLogout={showComingSoon}
      onPressWithdraw={showComingSoon}
      toast={toast.props}
    />
  );
}

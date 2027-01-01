import { Linking } from 'react-native';

import { useToast } from '@/components/ui';
import { usePushSetting } from '@/push';
import { NotificationSettingsScreen } from '@/screens/settings';

export default function NotificationSettingsRoute() {
  const { status, saving, setEnabled } = usePushSetting();
  const toast = useToast();

  const handleChange = async (enabled: boolean) => {
    const result = await setEnabled(enabled);
    if (result === 'failed') {
      toast.show('알림 설정을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.');
    } else if (result === 'unsupported') {
      toast.show('이 기기에서는 푸시를 받을 수 없어요.');
    }
  };

  return (
    <NotificationSettingsScreen
      status={status}
      saving={saving}
      onChange={(enabled) => void handleChange(enabled)}
      onOpenSettings={() => {
        Linking.openSettings().catch(() => toast.show('설정을 열지 못했어요.'));
      }}
      toast={toast.props}
    />
  );
}

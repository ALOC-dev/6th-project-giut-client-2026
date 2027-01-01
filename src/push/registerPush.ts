import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getInstallationId } from './installationId';
import { registerPushDevice, unregisterPushDevice } from './pushApi';

// 안드로이드 알림 채널. 백엔드 발송에도 같은 ID를 써요
export const PUSH_CHANNEL_ID = 'default';

export type PushRegisterResult = 'registered' | 'unsupported' | 'denied' | 'failed';

function getProjectId(): string | undefined {
  const fromConfig: unknown = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof fromConfig === 'string') return fromConfig;
  return Constants.easConfig?.projectId;
}

function getAppVersion() {
  const version = Constants.expoConfig?.version;
  return version ? version.slice(0, 40) : undefined;
}

let inFlight: Promise<PushRegisterResult> | null = null;

/**
 * 알림 권한을 받고 이 기기의 Expo 푸시 토큰을 서버에 등록해요.
 * 로그인 직후, 학교 인증 직후, 로그인된 채로 앱을 켤 때, 토큰이 바뀔 때 불러요.
 * 실패해도 앱 사용은 그대로라서 던지지 않고 결과만 돌려줘요 (학교 인증 전에는 서버가 403을 줘요).
 */
export function registerForPushNotifications(): Promise<PushRegisterResult> {
  // 여러 곳에서 동시에 불러도 한 번만 등록해요
  inFlight ??= register().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function register(): Promise<PushRegisterResult> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return 'unsupported';
  // 시뮬레이터에서는 푸시 토큰을 받을 수 없어요
  if (!Device.isDevice) return 'unsupported';
  const projectId = getProjectId();
  if (!projectId) return 'unsupported';

  try {
    if (Platform.OS === 'android') {
      // 안드로이드 13 이상은 채널이 있어야 권한 창이 떠요
      await Notifications.setNotificationChannelAsync(PUSH_CHANNEL_ID, {
        name: '기본 알림',
        importance: AndroidImportance.HIGH,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== 'granted') return 'denied';

    // getDevicePushTokenAsync의 토큰은 형식이 달라서 서버가 받지 않아요
    const { data: pushToken } = await Notifications.getExpoPushTokenAsync({ projectId });
    await registerPushDevice(await getInstallationId(), {
      pushToken,
      platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
      appVersion: getAppVersion(),
    });
    return 'registered';
  } catch {
    return 'failed';
  }
}

/** 로그아웃 전에 이 기기로 푸시를 그만 보내게 해요. 실패해도 로그아웃은 이어가요. */
export async function unregisterForPushNotifications() {
  try {
    await unregisterPushDevice(await getInstallationId());
  } catch {
    // 서버가 못 받아도 로그아웃은 계속해요
  }
}

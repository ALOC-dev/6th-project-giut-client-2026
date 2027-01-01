import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getApiErrorStatus } from '@/api/errors';

import { getInstallationId } from './installationId';
import { registerPushDevice, unregisterPushDevice } from './pushApi';
import { getPushPreference, savePushPreference } from './pushPreference';

// 안드로이드 알림 채널. 백엔드 발송에도 같은 ID를 써요
export const PUSH_CHANNEL_ID = 'default';

// disabled: 알림 설정에서 꺼서 등록하지 않았어요
// unverified: 학교 인증 전이라 서버가 받지 않았어요 (인증이 끝나면 다시 등록해요)
// cancelled: 등록하는 사이에 로그아웃하거나 알림을 꺼서 서버에 보내지 않았어요
export type PushRegisterResult =
  'registered' | 'disabled' | 'unsupported' | 'denied' | 'unverified' | 'failed' | 'cancelled';

// 로그아웃할 때 등록 해제를 기다리는 최대 시간. 인터넷이 끊겨도 로그아웃이 오래 멈추지 않게 해요
export const UNREGISTER_WAIT_MS = 3_000;
// 푸시 토큰을 기다리는 최대 시간. 인터넷이 끊기면 iOS가 답을 주지 않을 수 있어요
export const TOKEN_WAIT_MS = 15_000;

function getProjectId(): string | undefined {
  const fromConfig: unknown = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof fromConfig === 'string') return fromConfig;
  return Constants.easConfig?.projectId;
}

function getAppVersion() {
  const version = Constants.expoConfig?.version;
  return version ? version.slice(0, 40) : undefined;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// 앱을 켠 뒤 이 로그인으로 서버에 등록했는지
let registered = false;
export const isPushRegistered = () => registered;

let inFlight: Promise<PushRegisterResult> | null = null;
// 등록하는 중에 토큰이 바뀌었으면, 끝난 뒤 새 토큰으로 한 번 더 등록해요
let registerAgain = false;
// 로그아웃하거나 알림을 끌 때마다 올려요. 그 전에 시작한 등록은 서버에 보내지 않아요
let session = 0;
// 시간이 지나 기다리지 않은 등록 해제. 다음 로그인의 등록이 이보다 먼저 가지 않게 기다려요
let pendingUnregister: Promise<void> | null = null;

/**
 * 알림 권한을 받고 이 기기의 Expo 푸시 토큰을 서버에 등록해요.
 * 로그인 직후, 학교 인증 직후, 로그인된 채로 앱을 켤 때, 토큰이 바뀔 때 불러요.
 * 실패해도 앱 사용은 그대로라서 던지지 않고 결과만 돌려줘요 (학교 인증 전에는 서버가 403을 줘요).
 * 토큰이 바뀌어서 부를 때는 refresh를 켜요. 진행 중인 등록이 옛 토큰을 보냈을 수 있어서 한 번 더 등록해요.
 */
export function registerForPushNotifications({
  refresh = false,
} = {}): Promise<PushRegisterResult> {
  // 여러 곳에서 동시에 불러도 한 번만 등록해요
  if (inFlight) {
    if (refresh) registerAgain = true;
    return inFlight;
  }
  inFlight = registerUntilSettled().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function registerUntilSettled() {
  const startedIn = session;
  // 앞서 로그아웃하며 보낸 등록 해제가 이 등록보다 늦게 도착하지 않게 기다려요
  await pendingUnregister;
  let result: PushRegisterResult;
  do {
    registerAgain = false;
    result = await register(startedIn);
  } while (registerAgain && result !== 'cancelled');
  return result;
}

async function register(startedIn: number): Promise<PushRegisterResult> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return 'unsupported';
  // 시뮬레이터에서는 푸시 토큰을 받을 수 없어요
  if (!Device.isDevice) return 'unsupported';
  const projectId = getProjectId();
  if (!projectId) return 'unsupported';
  // 알림 설정에서 껐으면 권한도 묻지 않아요
  const preference = await getPushPreference();
  if (preference !== 'on') {
    if (preference === 'turning-off') await finishTurningOff();
    return 'disabled';
  }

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
    const { data: pushToken } = await withTimeout(
      Notifications.getExpoPushTokenAsync({ projectId }),
      TOKEN_WAIT_MS,
    );
    const installationId = await getInstallationId();
    // 권한 창을 보는 사이에 로그아웃했으면 보내지 않아요 (보내면 로그아웃한 기기로 푸시가 가요)
    if (startedIn !== session) return 'cancelled';
    await registerPushDevice(installationId, {
      pushToken,
      platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
      appVersion: getAppVersion(),
    });
    // 보내는 사이에 로그아웃하거나 껐으면 곧 등록이 풀려요
    registered = startedIn === session;
    return 'registered';
  } catch (error) {
    if (startedIn !== session) return 'cancelled';
    return getApiErrorStatus(error) === 403 ? 'unverified' : 'failed';
  }
}

/** 진행 중인 등록이 있으면 끝난 뒤에 해제해요 (해제 뒤에 등록이 도착하면 다시 등록돼요). */
function startUnregister() {
  session += 1;
  registered = false;
  const running = inFlight;
  const request = (async () => {
    await running;
    await unregisterPushDevice(await getInstallationId());
  })();
  const settled: Promise<void> = request
    .catch(() => undefined)
    .finally(() => {
      if (pendingUnregister === settled) pendingUnregister = null;
    });
  pendingUnregister = settled;
  return request;
}

/** 알림 설정에서 켤 때. 권한이 없으면 물어보고 등록해요. 등록하지 못하면 꺼진 상태로 되돌려요. */
export async function enablePush(): Promise<PushRegisterResult> {
  await savePushPreference('on');
  const result = await registerForPushNotifications({ refresh: true });
  // 권한이 없거나(기기 설정에서 허용하면 등록돼요) 도중에 로그아웃했으면 켠 채로 둬요
  if (result === 'failed' || result === 'unsupported') await savePushPreference('off');
  return result;
}

/** 알림 설정에서 끌 때. 서버가 못 받으면 푸시가 계속 오니까, 켜진 상태로 되돌리고 던져요. */
export async function disablePush() {
  // 먼저 저장해서, 끄는 사이에 토큰이 바뀌어도 다시 등록하지 않게 해요
  await savePushPreference('turning-off');
  const request = startUnregister();
  const startedIn = session;
  try {
    await request;
  } catch (error) {
    // 403: 학교 인증 전이면 등록된 적이 없어서 끈 것으로 봐요
    // 기다리는 사이에 로그아웃했으면 거기서 등록을 풀어요. 다시 등록하면 로그아웃한 기기로 푸시가 가요
    if (getApiErrorStatus(error) !== 403 && startedIn === session) {
      await savePushPreference('on');
      // 끄면서 취소한 등록이 있었을 수 있어서 다시 등록해요
      void registerForPushNotifications();
      throw error;
    }
  }
  await savePushPreference('off');
}

/** 끄는 중에 앱이 꺼져서 서버에 알리지 못했으면 이어서 알려요. 실패하면 다음에 다시 해요. */
async function finishTurningOff() {
  try {
    await unregisterPushDevice(await getInstallationId());
    // 그사이 다시 켰으면 그대로 둬요
    if ((await getPushPreference()) === 'turning-off') await savePushPreference('off');
  } catch {
    // 다음에 앱을 켤 때 다시 알려요
  }
}

/**
 * 로그아웃 전에 이 기기로 푸시를 그만 보내게 해요. 실패해도 로그아웃은 이어가요.
 * 최대 UNREGISTER_WAIT_MS만 기다리고, 그 뒤에도 요청은 이어서 보내요.
 */
export async function unregisterForPushNotifications() {
  // 서버가 못 받아도 로그아웃은 계속해요
  const request = startUnregister().catch(() => undefined);

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, UNREGISTER_WAIT_MS);
  });
  await Promise.race([request, timeout]);
  clearTimeout(timer);
}

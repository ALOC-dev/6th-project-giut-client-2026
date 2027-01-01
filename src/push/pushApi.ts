import { apiClient } from '@/api/client';

export type PushPlatform = 'IOS' | 'ANDROID';

export type PushDeviceRequest = {
  pushToken: string;
  platform: PushPlatform;
  appVersion?: string;
};

const PUSH_DEVICES_PATH = '/api/push-devices';

/** 이 기기의 Expo 푸시 토큰을 서버에 등록해요. 같은 기기로 여러 번 불러도 괜찮아요. */
export async function registerPushDevice(installationId: string, request: PushDeviceRequest) {
  await apiClient.put(`${PUSH_DEVICES_PATH}/${encodeURIComponent(installationId)}`, request);
}

/** 이 기기로 푸시를 그만 보내게 해요 (로그아웃할 때). */
export async function unregisterPushDevice(installationId: string) {
  await apiClient.delete(`${PUSH_DEVICES_PATH}/${encodeURIComponent(installationId)}`);
}

/** 푸시로 온 알림을 눌렀을 때 읽음으로 바꿔요. */
export async function markNotificationRead(notificationId: number) {
  await apiClient.patch(`/api/notifications/${notificationId}/read`);
}

import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { apiClient } from './client';

// 서버가 받는 최대 글자 수. 넘으면 문의 전체가 거절돼요
export const MAX_BUG_REPORT_LENGTH = 1000;
const MAX_APP_VERSION_LENGTH = 50;
const MAX_DEVICE_LENGTH = 100;

// 예: "iPhone 15 Pro, iOS 19.1". 알 수 없는 값은 빼요
// Android는 Device.osName이 긴 빌드 이름으로 오는 기기가 있어서 Platform으로 구분해요
function getDeviceText() {
  const osName = Platform.OS === 'android' ? 'Android' : Device.osName;
  const os = [osName, Device.osVersion].filter(Boolean).join(' ');
  return [Device.modelName, os].filter(Boolean).join(', ');
}

// 문의(버그 제보) 보내기. 문제를 찾기 쉽게 앱 버전과 기기 정보를 함께 보내요
// 24시간에 10건을 넘으면 429예요
export async function sendBugReport(content: string) {
  await apiClient.post('/api/bug-reports', {
    content,
    appVersion: Constants.expoConfig?.version?.slice(0, MAX_APP_VERSION_LENGTH),
    device: getDeviceText().slice(0, MAX_DEVICE_LENGTH) || undefined,
  });
}

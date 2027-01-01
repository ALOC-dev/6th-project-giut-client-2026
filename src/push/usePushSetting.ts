import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getPushPreference } from './pushPreference';
import {
  disablePush,
  enablePush,
  isPushRegistered,
  registerForPushNotifications,
} from './registerPush';

// askable: 아직 안 물어봤거나 다시 물어볼 수 있어요. blocked: 기기 설정에서만 켤 수 있어요
type PushPermission = 'granted' | 'askable' | 'blocked';

export type PushSettingStatus = 'loading' | 'blocked' | 'on' | 'off';
export type PushSettingResult = 'saved' | 'denied' | 'unsupported' | 'failed';

async function getPushPermission(): Promise<PushPermission> {
  try {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    return canAskAgain ? 'askable' : 'blocked';
  } catch {
    return 'askable';
  }
}

async function save(next: boolean): Promise<PushSettingResult> {
  try {
    if (!next) {
      await disablePush();
      return 'saved';
    }
    const result = await enablePush();
    if (result === 'registered' || result === 'unverified') return 'saved';
    return result === 'denied' || result === 'unsupported' ? result : 'failed';
  } catch {
    return 'failed';
  }
}

/** 알림 설정 화면의 스위치 상태. 기기 설정에 다녀오면 권한을 다시 확인해요. */
export function usePushSetting() {
  const [current, setCurrent] = useState<{ permission: PushPermission; enabled: boolean } | null>(
    null,
  );
  // 저장하는 중에는 누른 값을 먼저 보여줘요
  const [saving, setSaving] = useState<boolean | null>(null);
  const savingRef = useRef(false);
  const latestRefresh = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++latestRefresh.current;
    const [permission, preference] = await Promise.all([getPushPermission(), getPushPreference()]);
    const enabled = preference === 'on';
    // 저장이 끝나면 다시 읽어요. 더 늦게 시작한 확인이 있으면 그 결과만 써요
    if (savingRef.current || id !== latestRefresh.current) return;
    // 켜져 있는데 아직 등록하지 못했으면 등록해요
    // (기기 설정에서 방금 알림을 켰거나, 앱을 켤 때 인터넷이 끊겨 있었던 경우)
    if (enabled && permission === 'granted' && !isPushRegistered()) {
      void registerForPushNotifications();
    }
    setCurrent({ permission, enabled });
  }, []);

  useEffect(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  /** 저장하는 중에 다시 부르면 null이에요. */
  const setEnabled = useCallback(
    async (next: boolean): Promise<PushSettingResult | null> => {
      if (savingRef.current) return null;
      savingRef.current = true;
      setSaving(next);
      const result = await save(next);
      savingRef.current = false;
      await refresh();
      setSaving(null);
      return result;
    },
    [refresh],
  );

  let status: PushSettingStatus = 'loading';
  if (saving !== null) status = saving ? 'on' : 'off';
  else if (current?.permission === 'blocked') status = 'blocked';
  else if (current) status = current.enabled && current.permission === 'granted' ? 'on' : 'off';

  return { status, saving: saving !== null, setEnabled };
}

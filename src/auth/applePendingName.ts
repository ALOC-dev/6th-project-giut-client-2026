import * as SecureStore from 'expo-secure-store';

const APPLE_PENDING_NAME_KEY = 'giut.auth.apple-pending-name';

export type AppleName = {
  givenName: string | null;
  familyName: string | null;
};

type StoredAppleName = AppleName & { user: string };

function isStoredAppleName(value: unknown): value is StoredAppleName {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const isNullableString = (field: unknown) => field === null || typeof field === 'string';

  return (
    typeof record.user === 'string' &&
    isNullableString(record.givenName) &&
    isNullableString(record.familyName)
  );
}

export async function savePendingAppleName(user: string, name: AppleName) {
  const stored: StoredAppleName = { user, ...name };
  await SecureStore.setItemAsync(APPLE_PENDING_NAME_KEY, JSON.stringify(stored)).catch(() => {});
}

export async function getPendingAppleName(user: string): Promise<AppleName | null> {
  try {
    const raw = await SecureStore.getItemAsync(APPLE_PENDING_NAME_KEY);
    if (!raw) return null;

    const stored: unknown = JSON.parse(raw);
    if (!isStoredAppleName(stored) || stored.user !== user) return null;
    return { givenName: stored.givenName, familyName: stored.familyName };
  } catch {
    return null;
  }
}

export async function clearPendingAppleName() {
  await SecureStore.deleteItemAsync(APPLE_PENDING_NAME_KEY).catch(() => {});
}

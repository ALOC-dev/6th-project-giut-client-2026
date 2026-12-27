// 관리자 웹의 로그인 정보
// 앱 로그인(SecureStore)과 섞이지 않게 브라우저 저장소에 따로 보관해요
export type AdminSession = {
  id: number;
  email: string;
  nickname: string;
  accessToken: string;
  refreshToken: string;
};

const STORAGE_KEY = 'giut.admin.session';

type Listener = () => void;
const listeners = new Set<Listener>();

// 저장소를 매번 읽으면 객체가 새로 만들어져서, 한 번 읽은 값을 기억해 같은 객체를 돌려줘요
let cached: AdminSession | null | undefined;

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isAdminSession(value: unknown): value is AdminSession {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'number' &&
    typeof v.email === 'string' &&
    typeof v.nickname === 'string' &&
    typeof v.accessToken === 'string' &&
    typeof v.refreshToken === 'string'
  );
}

function readStorage(): AdminSession | null {
  const raw = getStorage()?.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAdminSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getAdminSession(): AdminSession | null {
  if (cached === undefined) cached = readStorage();
  return cached;
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function saveAdminSession(session: AdminSession) {
  cached = session;
  getStorage()?.setItem(STORAGE_KEY, JSON.stringify(session));
  emit();
}

export function clearAdminSession() {
  cached = null;
  getStorage()?.removeItem(STORAGE_KEY);
  emit();
}

export function subscribeAdminSession(listener: Listener) {
  listeners.add(listener);

  // 다른 탭에서 로그아웃하거나 로그인하면 이 탭도 따라가요
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    cached = readStorage();
    listener();
  };
  // 앱(네이티브)의 window에는 addEventListener가 없어요
  const canListen = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
  if (canListen) window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    if (canListen) window.removeEventListener('storage', onStorage);
  };
}

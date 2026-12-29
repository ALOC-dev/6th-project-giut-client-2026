// 관리자 웹의 로그인 정보
// 앱 로그인(SecureStore)과 섞이지 않게 브라우저 저장소에 따로 보관해요
// refreshToken은 저장하지 않아요. 서버의 토큰 재발급은 학생 회원용이라 관리자는 쓸 일이 없고,
// 브라우저 저장소는 스크립트가 읽을 수 있어서, 털렸을 때 오래 쓰일 수 있는 토큰은 남기지 않아요
export type AdminSession = {
  id: number;
  email: string;
  nickname: string;
  accessToken: string;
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
    typeof v.accessToken === 'string'
  );
}

// 저장소가 꽉 찼거나 사생활 보호 모드라 쓰지 못해도 멈추지 않게 해요
// 이때는 이 탭에서만 로그인이 유지되고, 새로고침하면 다시 로그인해야 해요
function writeStorage(session: AdminSession | null) {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (session) storage.setItem(STORAGE_KEY, JSON.stringify(session));
    else storage.removeItem(STORAGE_KEY);
  } catch {
    // 저장하지 못해도 메모리(cached)의 로그인은 그대로 써요
  }
}

function readStorage(): AdminSession | null {
  const raw = getStorage()?.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isAdminSession(parsed)) return null;
    const { id, email, nickname, accessToken } = parsed;
    const session = { id, email, nickname, accessToken };
    // 예전에 저장한 로그인 정보에 refreshToken 등이 남아 있으면 빼고 다시 저장해요 (로그인은 유지)
    if (Object.keys(parsed).length !== Object.keys(session).length) writeStorage(session);
    return session;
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
  writeStorage(session);
  emit();
}

export function clearAdminSession() {
  cached = null;
  writeStorage(null);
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

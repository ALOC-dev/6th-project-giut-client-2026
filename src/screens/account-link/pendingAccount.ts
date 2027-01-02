import type { SocialProvider } from '@/api';

// 설정에서 연결하려고 로그인한 계정. 지금 로그인은 그대로 두고 메모리에만 잠깐 들고 있어요
// (토큰을 화면 주소에 넣지 않으려고 여기에 둬요)
export type PendingAccount = { provider: SocialProvider; accessToken: string };

let pendingAccount: PendingAccount | null = null;

export function setPendingAccount(account: PendingAccount | null) {
  pendingAccount = account;
}

export function getPendingAccount() {
  return pendingAccount;
}

// 연결하려고 카카오, Apple에 로그인하는 중인지. 카카오 앱에서 돌아올 때 /oauth 화면이 위에 쌓이면
// 그 화면이 이것을 보고 스스로 닫혀요
let signingIn = false;

export function setLinkSigningIn(value: boolean) {
  signingIn = value;
}

export function isLinkSigningIn() {
  return signingIn;
}

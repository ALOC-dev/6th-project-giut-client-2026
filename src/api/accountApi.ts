import { apiClient } from './client';

// 인터넷이 느려도 로그아웃이 오래 걸리지 않게 기본(10초)보다 짧게 기다려요
const LOGOUT_TIMEOUT_MS = 5_000;
// 탈퇴는 지울 데이터가 많을 수 있고, 응답을 못 받으면 탈퇴됐는지 알 수 없어서 기본보다 길게 기다려요
const WITHDRAW_TIMEOUT_MS = 20_000;

// 로그아웃. 서버가 이 계정으로 발급한 모든 토큰을 못 쓰게 해서, 다른 기기에서도 로그아웃돼요
export async function logout() {
  await apiClient.post('/api/auth/logout', undefined, { timeout: LOGOUT_TIMEOUT_MS });
}

// 회원 탈퇴. 개인정보가 바로 지워지고 되돌릴 수 없어요
// 팀장인 팀은 서버가 다른 팀원에게 넘겨요. 넘겨받을 팀원이 없으면 409예요
// 카카오, Apple 연결 끊기도 서버가 해요
export async function withdraw() {
  await apiClient.delete('/api/users/me', { timeout: WITHDRAW_TIMEOUT_MS });
}

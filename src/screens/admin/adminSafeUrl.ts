// 서버나 AI가 보낸 주소는 http(s)만 열어요 (javascript: 같은 주소를 막아요)
export function toSafeUrl(value: string | null | undefined): string | null {
  const url = value?.trim();
  if (!url || !/^https?:\/\/[^\s]+$/i.test(url)) return null;
  return url;
}

// 주소의 userId는 글자라서 숫자로 바꿔요. 양의 정수가 아니면 없는 사용자로 보고 undefined를 돌려줘요
export function parseUserId(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  const userId = Number(raw);
  return Number.isInteger(userId) && userId > 0 ? userId : undefined;
}

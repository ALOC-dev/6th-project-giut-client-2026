// 0으로 시작하지 않는 숫자로만 된 글자 (예: '12'). '1e3', '0x10', ' 5 ' 같은 값은 거르려고 Number()보다 먼저 검사해요
const USER_ID_PATTERN = /^[1-9]\d*$/;

// 주소의 userId는 글자라서 숫자로 바꿔요. 양의 정수가 아니면 없는 사용자로 보고 undefined를 돌려줘요
export function parseUserId(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === undefined || !USER_ID_PATTERN.test(raw)) return undefined;

  // 너무 긴 숫자는 정확하게 나타낼 수 없어서 걸러요
  const userId = Number(raw);
  return Number.isSafeInteger(userId) ? userId : undefined;
}

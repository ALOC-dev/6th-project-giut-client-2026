// 학년 선택지. 5학년 이상과 졸업을 나눠요. 프로필 편집과 프로필 만들기에서 같이 써요
// 화면 값: 1~4학년, 5 = 5학년+, 6 = 졸업
export const GRADE_SEGMENTS = [
  { key: '1', label: '1학년' },
  { key: '2', label: '2학년' },
  { key: '3', label: '3학년' },
  { key: '4', label: '4학년' },
  { key: '5', label: '5학년+' },
  { key: '6', label: '졸업' },
];

const GRADUATED = 6;

// 지금 API 값: 1~4학년, 5 = 졸업. 5학년+를 나타낼 값이 없어요
// 서버 값과 화면 값이 다르니, 서버에서 받거나 서버로 보낼 때는 꼭 아래 함수를 거쳐요
// TODO: 백엔드가 5학년+ 값을 추가하면 두 함수를 새 규칙에 맞추기
const API_GRADUATED = 5;
const API_MAX_GRADE = 4;

// 서버 값 → 화면 값
export function fromApiGrade(apiGrade: number) {
  return apiGrade >= API_GRADUATED ? GRADUATED : apiGrade;
}

// 화면 값 → 서버 값
// TODO: 지금 API에는 5학년+가 없어서 4로 보내요. 백엔드가 값을 추가하면 바꾸기
export function toApiGrade(grade: number) {
  if (grade === GRADUATED) return API_GRADUATED;
  return Math.min(grade, API_MAX_GRADE);
}

// 서버 값을 화면에 보여줄 글자로 (예: 3 → 3학년, 5 → 졸업)
export function formatApiGrade(apiGrade: number) {
  const grade = fromApiGrade(apiGrade);
  return GRADE_SEGMENTS.find(({ key }) => key === String(grade))?.label ?? `${apiGrade}학년`;
}

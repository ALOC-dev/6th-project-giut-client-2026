// 학년 선택지. 5학년 이상과 졸업을 나눠요. 프로필 편집과 프로필 만들기에서 같이 써요
// 서버와 화면이 같은 값을 써요: 1~4학년, 5 = 5학년+, 6 = 졸업
export const GRADE_SEGMENTS = [
  { key: '1', label: '1학년' },
  { key: '2', label: '2학년' },
  { key: '3', label: '3학년' },
  { key: '4', label: '4학년' },
  { key: '5', label: '5학년+' },
  { key: '6', label: '졸업' },
];

// 학년 값을 화면에 보여줄 글자로 (예: 3 → 3학년, 6 → 졸업)
export function formatGrade(grade: number) {
  return GRADE_SEGMENTS.find(({ key }) => key === String(grade))?.label ?? `${grade}학년`;
}

// 공개 프로필에 보일 수 있는 포트폴리오 수 (서버 제한)
export const MAX_SHOWCASE_COUNT = 6;

// 새 포트폴리오를 넣은 뒤의 공개 순서
// 서버는 새 항목을 무조건 1번에 넣지만, 우리는 대표는 건드리지 않고 대표 바로 아래에 넣어요
// - showcaseIds: 추가하기 전의 공개 목록 (공개 순서대로)
// - 6개를 넘으면 대표와 새 항목이 아닌 맨 뒤 항목이 보관 중으로 밀려나요 (대표는 밀려나지 않아요)
// - 대표가 없으면 서버와 같아요 (새 항목이 1번)
export function placeNewShowcaseItem(
  showcaseIds: number[],
  representativeId: number | null,
  newId: number,
) {
  const repIndex = representativeId === null ? -1 : showcaseIds.indexOf(representativeId);
  const ids = [...showcaseIds];
  ids.splice(repIndex + 1, 0, newId);

  for (let index = ids.length - 1; ids.length > MAX_SHOWCASE_COUNT && index >= 0; index -= 1) {
    if (ids[index] !== representativeId && ids[index] !== newId) ids.splice(index, 1);
  }
  return ids;
}

import { space } from '@/theme';

// 당겨서 새로고침의 크기와 거리. 화면을 그리는 쪽(worklet)에서도 부르는 계산이에요

const VIEWBOX_WIDTH = 100;
const VIEWBOX_HEIGHT = 84;
export const PULL_VIEWBOX = `0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`;
export const PULL_ART_WIDTH = 64;
export const PULL_ART_HEIGHT = (PULL_ART_WIDTH * VIEWBOX_HEIGHT) / VIEWBOX_WIDTH;
const ART_SCALE = PULL_ART_WIDTH / VIEWBOX_WIDTH;
// 그림이 viewBox에서 차지하는 세로 범위 (머리 위 4 ~ 팔 아래 80)
const ART_TOP = 4 * ART_SCALE;
const ART_BOTTOM = 80 * ART_SCALE;
export const PULL_PADDING_BOTTOM = space[1];

// 그림 아래쪽이 절반쯤 보일 때부터 새로고침 높이까지 아래에서 위로 파랗게 차올라요
// 차오르는 구간이 길수록 천천히 차요 (손가락으로 약 110px)
export const FILL_START_HEIGHT = PULL_ART_HEIGHT / 2 + PULL_PADDING_BOTTOM;
export const REFRESH_THRESHOLD = 96;
// 새로고침하는 동안도 놓은 높이 그대로 둬서, 그림이 위아래로 움직이지 않아요
export const REFRESH_HEIGHT = REFRESH_THRESHOLD;
const MAX_PULL_DISTANCE = 136;
const PULL_DAMPING = 0.6;
// 목록이 맨 위에 있다고 보는 범위. 소수점으로 남는 위치도 맨 위로 봐요
export const TOP_TOLERANCE = 1;

/** 맨 위에서 당기기 시작한 뒤로 손가락이 내려간 만큼 영역이 커져요. */
export function toPullDistance(translationY: number, anchor: number) {
  'worklet';
  return Math.max(0, Math.min(MAX_PULL_DISTANCE, (translationY - anchor) * PULL_DAMPING));
}

/** 진한 그림이 보이는 높이. 그림이 절반쯤 보이기 전에는 비어 있고, 새로고침 높이에서 꽉 차요. */
export function toFillHeight(pull: number) {
  'worklet';
  const progress = Math.max(
    0,
    Math.min(1, (pull - FILL_START_HEIGHT) / (REFRESH_THRESHOLD - FILL_START_HEIGHT)),
  );
  const empty = PULL_ART_HEIGHT - ART_BOTTOM;
  const full = PULL_ART_HEIGHT - ART_TOP;
  return empty + (full - empty) * progress;
}

/** 당긴 영역과 첫 카드 사이 간격. 조금 당기면 생기기 시작해 새로고침 높이에서 다 벌어져요. */
export function toCardGap(pull: number) {
  'worklet';
  const start = 12;
  const progress = Math.max(0, Math.min(1, (pull - start) / (REFRESH_THRESHOLD - start)));
  return space[4] * progress;
}

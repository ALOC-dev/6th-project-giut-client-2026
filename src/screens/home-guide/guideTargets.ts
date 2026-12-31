import type { ComponentRef } from 'react';
import type { View } from 'react-native';

type ViewNode = ComponentRef<typeof View>;

// 홈 첫 방문 안내가 짚어주는 곳. 화면 여기저기(홈 섹션, 하단 탭)에 있어서 이름으로 모아 둬요
export type GuideTargetKey = 'home.deadline' | 'home.category' | 'tab.giuthub' | 'tab.team';

export type GuideRect = { x: number; y: number; width: number; height: number };

const targets = new Map<GuideTargetKey, ViewNode>();
const refs = new Map<GuideTargetKey, (node: ViewNode | null) => void>();

/** 짚어줄 뷰에 붙이는 ref. 같은 이름이면 같은 함수를 돌려줘서 그릴 때마다 다시 붙지 않아요. */
export function guideTargetRef(key: GuideTargetKey) {
  let ref = refs.get(key);
  if (!ref) {
    ref = (node: ViewNode | null) => {
      if (node) targets.set(key, node);
      else targets.delete(key);
    };
    refs.set(key, ref);
  }
  return ref;
}

// 재는 결과가 이 시간 안에 오지 않으면 (재는 사이 뷰가 사라지는 등) 못 찾은 것으로 봐요
export const MEASURE_TIMEOUT_MS = 500;

/** 짚어줄 뷰의 화면 위치. 아직 그려지지 않았거나 크기가 없거나 답이 늦으면 null이에요. */
export function measureGuideTarget(key: GuideTargetKey): Promise<GuideRect | null> {
  const node = targets.get(key);
  if (!node) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), MEASURE_TIMEOUT_MS);
    node.measureInWindow((x, y, width, height) => {
      clearTimeout(timer);
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null);
    });
  });
}

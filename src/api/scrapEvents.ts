// 스크랩하거나 해제하는 요청이 성공했을 때만 알려요
// 공모전 상세를 받을 때 오는 scrapped처럼 바뀌지 않은 값은 알리지 않아서, 스크랩 목록을 다시 받을지 판단할 때 써요
export type ScrapTarget = 'competition' | 'team';

type ScrapChangeListener = (target: ScrapTarget) => void;

const listeners = new Set<ScrapChangeListener>();

export function subscribeScrapChange(listener: ScrapChangeListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitScrapChange(target: ScrapTarget) {
  for (const listener of listeners) listener(target);
}

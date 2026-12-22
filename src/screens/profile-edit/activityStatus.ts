import type { ActivityStatus } from '@/api/profile';
import { color } from '@/theme';

// 프로필 수정 API의 activityStatus 값
export type { ActivityStatus };

type ActivityStatusOption = {
  key: ActivityStatus;
  label: string;
  description: string;
  dotColor: string;
};

// TODO: 이름과 설명은 임시. 기획 문구가 정해지면 맞추기
export const ACTIVITY_STATUS_OPTIONS: ActivityStatusOption[] = [
  {
    key: 'LOOKING_FOR_TEAM',
    label: '팀 찾는 중',
    description: '팀장들에게 내 프로필이 추천돼요',
    dotColor: color.success,
  },
  {
    key: 'OPEN_TO_OFFERS',
    label: '제안 받는 중',
    description: '직접 찾지는 않지만 팀 제안은 받을 수 있어요',
    dotColor: color.pending,
  },
  {
    key: 'RESTING',
    label: '쉬는 중',
    description: '기웃허브에 내 프로필이 보이지 않아요',
    dotColor: color.textFaint,
  },
];

// 활동 상태 코드 → 화면에 보여줄 이름과 점 색 (편집 화면 목록과 같은 값)
// 모르는 코드면 첫 번째(팀 찾는 중)로 보여줘요
export function getActivityStatusOption(status: ActivityStatus) {
  return ACTIVITY_STATUS_OPTIONS.find((it) => it.key === status) ?? ACTIVITY_STATUS_OPTIONS[0];
}

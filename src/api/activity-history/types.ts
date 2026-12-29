import type { ActivityCategory, ActivityHistory } from '../profile/types';

export type ActivityHistoryListResponse = {
  activityHistories: ActivityHistory[];
};

// 활동 이력 추가, 수정 요청. 다섯 값 모두 필수예요
export type ActivityHistoryRequest = {
  category: ActivityCategory;
  title: string; // 최대 100자
  organization: string; // 최대 100자
  startMonth: string; // 'YYYY-MM'
  endMonth: string; // 'YYYY-MM'
};

// 서버 알림 응답 (NotificationResponse)
// type은 서버에 새 종류가 생겨도 받을 수 있게 string으로 둬요
export type NotificationResponse = {
  id: number;
  type: string;
  title: string;
  body: string;
  actionPath: string | null;
  payload: Record<string, unknown>;
  read: boolean;
  readAt: string | null;
  createdAt: string; // ISO 시각
};

// 알림 목록 한 페이지 (최신순 커서 방식)
export type NotificationPage = {
  notifications: NotificationResponse[];
  nextCursor: number | null; // 다음 페이지를 받을 때 cursor로 보내요
  hasNext: boolean;
};

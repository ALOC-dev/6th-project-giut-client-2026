import { QueryClient } from '@tanstack/react-query';

import {
  adminCompetitionKeys,
  findCachedAdminCompetitionListParams,
} from '../adminCompetitionQueries';

describe('findCachedAdminCompetitionListParams', () => {
  it('공모전이 들어 있던 목록의 조회 조건을 돌려줘요', () => {
    // 캐시 정리 타이머(기본 5분)가 남으면 테스트가 끝나도 Jest가 종료되지 않아요
    const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const params = { page: 1, size: 20, publicationStatus: 'PUBLISHED' as const };
    queryClient.setQueryData(adminCompetitionKeys.list(params), {
      competitions: [{ id: 7 }],
      page: 1,
      size: 20,
      totalElements: 21,
      totalPages: 2,
      hasNext: false,
    });

    expect(findCachedAdminCompetitionListParams(queryClient, 7)).toEqual(params);
    expect(findCachedAdminCompetitionListParams(queryClient, 8)).toBeNull();
  });
});

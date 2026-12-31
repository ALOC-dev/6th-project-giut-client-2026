import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getAdminCompetitions } from '../adminCompetitionApi';
import { adminCompetitionKeys, useFreshAdminCompetition } from '../adminCompetitionQueries';
import type { AdminCompetition, AdminCompetitionList } from '../adminCompetitionTypes';

jest.mock('../adminCompetitionApi', () => ({ getAdminCompetitions: jest.fn() }));

const mockedGetList = getAdminCompetitions as jest.Mock;
const PARAMS = { page: 1, size: 20, closed: false };

const competition = (overrides: Partial<AdminCompetition> = {}) =>
  ({ id: 7, title: '기웃 해커톤', ...overrides }) as AdminCompetition;

const listOf = (competitions: AdminCompetition[]): AdminCompetitionList => ({
  competitions,
  page: 1,
  size: 20,
  totalElements: competitions.length,
  totalPages: 1,
  hasNext: false,
});

function setup() {
  // 캐시 정리 타이머(기본 5분)가 남으면 테스트가 끝나도 Jest가 종료되지 않아요
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false } },
  });
  // 목록 화면에서 이 공모전을 보고 수정 버튼을 누른 상황이에요
  // 목록은 수정 화면을 열기 조금 전에 받았어요
  queryClient.setQueryData(adminCompetitionKeys.list(PARAMS), listOf([competition()]), {
    updatedAt: Date.now() - 1000,
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

describe('useFreshAdminCompetition', () => {
  it('열었던 목록을 새로 받아 최신 값으로 열어요', async () => {
    // 응답을 직접 풀어서, 받기 전에는 예전 캐시가 아니라 로딩을 보여주는지 확인해요
    // (바로 풀리는 응답을 쓰면 첫 확인 전에 받아 버려서 실행 환경에 따라 결과가 달라져요)
    let respond: (list: AdminCompetitionList) => void = () => undefined;
    mockedGetList.mockImplementation(() => new Promise((resolve) => (respond = resolve)));
    const { wrapper } = setup();

    const { result } = await renderHook(() => useFreshAdminCompetition(7), { wrapper });

    expect(result.current.status).toBe('loading');
    await act(async () => respond(listOf([competition({ title: '바뀐 제목' })])));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current).toMatchObject({ competition: { title: '바뀐 제목' } });
    expect(mockedGetList).toHaveBeenCalledWith(PARAMS, expect.anything());
  });

  it('저장한 내용 때문에 목록 조건에서 빠져도 폼을 그대로 열어 둬요', async () => {
    mockedGetList.mockResolvedValue(listOf([competition()]));
    const { queryClient, wrapper } = setup();
    const { result } = await renderHook(() => useFreshAdminCompetition(7), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    // 마감일을 지난 날짜로 저장해서, 게시 중 목록을 다시 받으면 이 공모전이 없어요
    mockedGetList.mockClear();
    mockedGetList.mockResolvedValue(listOf([]));
    await act(() => queryClient.invalidateQueries({ queryKey: adminCompetitionKeys.all }));

    expect(mockedGetList).toHaveBeenCalled();
    expect(queryClient.getQueryData(adminCompetitionKeys.list(PARAMS))).toEqual(listOf([]));
    // 새 목록이 화면에 반영될 때까지 기다려요
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(result.current).toMatchObject({ status: 'ready', competition: { id: 7 } });
  });

  it('처음 새로 받은 목록에 없으면 찾지 못했다고 해요', async () => {
    mockedGetList.mockResolvedValue(listOf([]));
    const { wrapper } = setup();

    const { result } = await renderHook(() => useFreshAdminCompetition(7), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('missing'));
  });
});

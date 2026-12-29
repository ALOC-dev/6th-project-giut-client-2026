import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  ADMIN_COMPETITION_PAGE_SIZE,
  type AdminCompetition,
  useAdminCompetitions,
  useArchiveAdminCompetition,
  useArchiveAdminCompetitions,
} from '@/api/admin';
import { getApiErrorMessage } from '@/api/errors';
import { ErrorView, LoadingView, Text, Toast, useToast } from '@/components/ui';
import {
  ACTIVITY_LABEL,
  ACTIVITY_TABS,
  CATEGORY_LABEL,
  CATEGORY_OPTIONS,
  type ActivityType,
  type Category,
} from '@/screens/contests/contest';
import { color, radius, space } from '@/theme';

import { AdminPageHeader } from '../AdminPageHeader';
import { AdminConfirmDialog } from '../ui/AdminConfirmDialog';
import { AdminSmallButton } from '../ui/AdminSmallButton';
import { AdminPagination } from '../ui/AdminPagination';
import { AdminSearchField } from '../ui/AdminSearchField';
import { AdminSelect } from '../ui/AdminSelect';
import { AdminContestReviewDrawer } from './AdminContestReviewDrawer';
import type { ContestSavedNotice } from './AdminContestFormScreen';
import { AdminContestTable } from './AdminContestTable';
import { AdminContestTabs } from './AdminContestTabs';
import {
  canSelectRow,
  toAdminContestRow,
  toTabFilter,
  type AdminContestRow,
  type AdminContestTab,
} from './adminContestModel';

const SEARCH_DELAY_MS = 300;

const NO_SELECTION: ReadonlySet<number> = new Set();

const SAVED_MESSAGE: Record<ContestSavedNotice, string> = {
  created: '공모전을 등록했어요.',
  updated: '수정 내용을 저장했어요.',
};

const ACTIVITY_OPTIONS = [...ACTIVITY_TABS, 'NOT_ACTIVITY' as const].map((value) => ({
  value,
  label: ACTIVITY_LABEL[value],
}));
const CATEGORY_SELECT_OPTIONS = CATEGORY_OPTIONS.map((value) => ({
  value,
  label: CATEGORY_LABEL[value],
}));

export function AdminContestsScreen() {
  const [tab, setTab] = useState<AdminContestTab>('ALL');
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [activityType, setActivityType] = useState<ActivityType | ''>('');
  const [category, setCategory] = useState<Category | ''>('');
  const [page, setPage] = useState(0);
  // 고른 공모전 ID. 탭·검색·필터·페이지를 바꾸면 비워요 (보이는 목록 기준으로만 골라요)
  const [pickedIds, setPickedIds] = useState<ReadonlySet<number>>(NO_SELECTION);
  const [archiveTarget, setArchiveTarget] = useState<AdminContestRow | null>(null);
  const [reviewTarget, setReviewTarget] = useState<AdminCompetition | null>(null);
  const [now] = useState(() => new Date());
  const { show: showToast, props: toastProps } = useToast();
  const { saved } = useLocalSearchParams<{ saved?: string }>();

  // 등록·수정 화면에서 저장하고 돌아오면 알려주고, 새로고침해도 다시 뜨지 않게 주소에서 지워요
  useEffect(() => {
    if (saved !== 'created' && saved !== 'updated') return;
    showToast(SAVED_MESSAGE[saved]);
    router.setParams({ saved: undefined });
  }, [saved, showToast]);

  // 글자를 칠 때마다 요청하지 않게, 입력이 멈추면 검색해요
  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(keywordInput.trim());
      setPage(0);
      setPickedIds(NO_SELECTION);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const list = useAdminCompetitions({
    page,
    size: ADMIN_COMPETITION_PAGE_SIZE,
    keyword: keyword || undefined,
    activityType: activityType || undefined,
    category: category || undefined,
    ...toTabFilter(tab),
  });
  const archive = useArchiveAdminCompetition();
  const archiveMany = useArchiveAdminCompetitions();

  const rows = useMemo(
    () => list.data?.competitions.map((competition) => toAdminContestRow(competition, now)) ?? [],
    [list.data, now],
  );

  // 지금 표에 보이고 지울 수 있는 것만 남겨서, 지워지거나 사라진 줄은 자동으로 빠져요
  const selectableIds = useMemo(() => rows.filter(canSelectRow).map((row) => row.id), [rows]);
  const selectedIds = useMemo(
    () => new Set(selectableIds.filter((id) => pickedIds.has(id))),
    [pickedIds, selectableIds],
  );
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);

  const toggleSelected = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPickedIds(next);
  };
  const toggleAllSelected = () => {
    const allSelected = selectedIds.size === selectableIds.length;
    setPickedIds(allSelected ? NO_SELECTION : new Set(selectableIds));
  };
  const clearSelection = () => setPickedIds(NO_SELECTION);

  // 페이지를 옮기면 고른 것도 비워요
  const changePage = (next: number) => {
    setPage(next);
    setPickedIds(NO_SELECTION);
  };
  // 지운 뒤 이 페이지에 남는 줄이 없으면 앞 페이지로 가요 (마지막 페이지를 다 지운 경우)
  // 그대로 두면 빈 페이지에 페이지 버튼도 안 보여서 돌아갈 수가 없어요
  const leaveEmptiedPage = (deletedCount: number) => {
    if (page > 0 && deletedCount >= rows.length) changePage(page - 1);
  };

  const confirmArchiveMany = () => {
    const ids = [...selectedIds];
    // 확인 창이 떠 있는 사이 목록이 바뀌어 고른 게 다 사라졌으면 지울 것이 없어요
    if (ids.length === 0) {
      setBulkConfirmOpen(false);
      return;
    }
    archiveMany.mutate(ids, {
      onSuccess: ({ archivedIds, failedIds }) => {
        setBulkConfirmOpen(false);
        // 실패한 것만 고른 채로 남겨서 다시 시도할 수 있게 해요
        setPickedIds(new Set(failedIds));
        leaveEmptiedPage(archivedIds.length);
        showToast(
          failedIds.length === 0
            ? `${archivedIds.length}개를 삭제했어요.`
            : `${ids.length}개 중 ${archivedIds.length}개를 삭제했어요. ${failedIds.length}개는 삭제하지 못했어요.`,
        );
      },
      onError: () => {
        setBulkConfirmOpen(false);
        showToast('삭제하지 못했어요. 잠시 후 다시 시도해주세요.');
      },
    });
  };

  const openReview = (id: number) => {
    const competition = list.data?.competitions.find((item) => item.id === id);
    if (competition) setReviewTarget(competition);
  };

  const changeTab = (next: AdminContestTab) => {
    setTab(next);
    changePage(0);
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    archive.mutate(archiveTarget.id, {
      onSuccess: () => {
        setArchiveTarget(null);
        leaveEmptiedPage(1);
        showToast('삭제했어요.');
      },
      onError: (error) => {
        setArchiveTarget(null);
        showToast(getApiErrorMessage(error) ?? '삭제하지 못했어요. 잠시 후 다시 시도해주세요.');
      },
    });
  };

  return (
    <>
      <AdminPageHeader
        title="공모전 관리"
        description="AI가 모은 공모전을 검토하고, 직접 등록·수정해요."
        right={<CreateButton onPress={() => router.navigate('/admin/contests/new')} />}
      />

      <View style={styles.card}>
        <AdminContestTabs value={tab} onChange={changeTab} />

        {/* 검색은 왼쪽, 거르기는 오른쪽. 거르기 이름은 선택 상자 안 첫 줄(○○ 전체)로 보여줘요 */}
        <View style={styles.filters}>
          <View style={styles.search}>
            <AdminSearchField
              value={keywordInput}
              onChangeText={setKeywordInput}
              placeholder="공모전 이름이나 주최 기관으로 찾기"
            />
          </View>
          <View style={styles.selects}>
            <AdminSelect
              label="활동 유형"
              value={activityType}
              options={ACTIVITY_OPTIONS}
              placeholder="활동 유형 전체"
              highlightSelected
              width={156}
              onChange={(value) => {
                setActivityType(value);
                changePage(0);
              }}
            />
            <AdminSelect
              label="분야"
              value={category}
              options={CATEGORY_SELECT_OPTIONS}
              placeholder="분야 전체"
              highlightSelected
              width={156}
              onChange={(value) => {
                setCategory(value);
                changePage(0);
              }}
            />
            {activityType || category ? (
              <Pressable
                role="button"
                onPress={() => {
                  setActivityType('');
                  setCategory('');
                  changePage(0);
                }}
                style={styles.reset}
              >
                <Text variant="caption" color="textMuted" style={styles.resetText}>
                  초기화
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {list.isPending ? (
          <LoadingView variant="section" accessibilityLabel="공모전 목록을 불러오는 중" />
        ) : list.isError ? (
          <ErrorView
            variant="section"
            title="공모전 목록을 불러오지 못했어요"
            body={getApiErrorMessage(list.error) ?? '잠시 후 다시 시도해주세요.'}
            onRetry={() => void list.refetch()}
          />
        ) : rows.length === 0 ? (
          <View style={styles.empty}>
            <Text variant="body" color="textMuted">
              조건에 맞는 공모전이 없어요.
            </Text>
          </View>
        ) : (
          <View style={list.isPlaceholderData && styles.stale}>
            {selectedIds.size > 0 ? (
              <View style={styles.bulkBar}>
                <Text variant="label" color="brandStrong">
                  {`${selectedIds.size}개 선택됨`}
                </Text>
                <View style={styles.bulkActions}>
                  <AdminSmallButton label="선택 해제" onPress={clearSelection} />
                  <AdminSmallButton
                    label="선택 삭제"
                    variant="danger"
                    onPress={() => setBulkConfirmOpen(true)}
                  />
                </View>
              </View>
            ) : null}
            <AdminContestTable
              rows={rows}
              onReview={openReview}
              onEdit={(id) =>
                router.navigate({ pathname: '/admin/contests/[id]/edit', params: { id } })
              }
              onArchive={setArchiveTarget}
              selectedIds={selectedIds}
              onToggle={toggleSelected}
              onToggleAll={toggleAllSelected}
            />
            <AdminPagination page={page} totalPages={list.data.totalPages} onChange={changePage} />
          </View>
        )}
      </View>

      <AdminConfirmDialog
        visible={archiveTarget !== null}
        title="이 공모전을 삭제할까요?"
        description="앱의 목록과 상세에서 사라지고 되돌릴 수 없어요. 팀·채팅·스크랩 기록은 그대로 남아요."
        confirmLabel="삭제하기"
        loading={archive.isPending}
        onConfirm={confirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />
      <AdminConfirmDialog
        visible={bulkConfirmOpen}
        title={`고른 공모전 ${selectedIds.size}개를 삭제할까요?`}
        description="앱의 목록과 상세에서 사라지고 되돌릴 수 없어요. 팀·채팅·스크랩 기록은 그대로 남아요."
        confirmLabel={`${selectedIds.size}개 삭제하기`}
        confirmDisabled={selectedIds.size === 0}
        loading={archiveMany.isPending}
        onConfirm={confirmArchiveMany}
        onCancel={() => setBulkConfirmOpen(false)}
      />
      {reviewTarget ? (
        <AdminContestReviewDrawer
          key={reviewTarget.id}
          competition={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onDone={(decision) => {
            setReviewTarget(null);
            showToast(decision === 'APPROVE' ? '승인하고 게시했어요.' : '반려했어요.');
          }}
        />
      ) : null}
      <Toast {...toastProps} bottom={32} />
    </>
  );
}

function CreateButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ hovered }) => [styles.create, hovered && styles.createHover]}
    >
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
        <Path d="M12 5v14M5 12h14" stroke={color.surface} strokeWidth={2.4} strokeLinecap="round" />
      </Svg>
      <Text variant="label" color="surface">
        공모전 등록하기
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    height: 40,
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    backgroundColor: color.brand,
  },
  createHover: { backgroundColor: color.brandStrong },
  card: {
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    overflow: 'hidden',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
    paddingHorizontal: space[5],
    paddingVertical: space[4],
  },
  // 검색창(AdminSearchField)이 flex: 1이라, 감싸는 칸을 가로 방향으로 둬야 높이가 줄지 않고 폭만 늘어나요
  search: { flexDirection: 'row', flexGrow: 1, flexBasis: 320, maxWidth: 520 },
  selects: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  reset: { height: 40, paddingHorizontal: space[1.5], justifyContent: 'center' },
  resetText: { fontWeight: '600', textDecorationLine: 'underline' },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[5],
    paddingVertical: space[2],
    backgroundColor: color.brandSoft,
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
  },
  bulkActions: { flexDirection: 'row', gap: space[1.5] },
  empty: { alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  stale: { opacity: 0.6 },
});

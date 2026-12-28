import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  ADMIN_COMPETITION_PAGE_SIZE,
  type AdminCompetition,
  useAdminCompetitions,
  useArchiveAdminCompetition,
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
import { AdminPagination } from '../ui/AdminPagination';
import { AdminSearchField } from '../ui/AdminSearchField';
import { AdminSelect } from '../ui/AdminSelect';
import { AdminContestReviewDrawer } from './AdminContestReviewDrawer';
import type { ContestSavedNotice } from './AdminContestFormScreen';
import { AdminContestTable } from './AdminContestTable';
import { AdminContestTabs } from './AdminContestTabs';
import { toAdminContestRow, type AdminContestRow, type AdminContestTab } from './adminContestModel';

const SEARCH_DELAY_MS = 300;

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
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const list = useAdminCompetitions({
    page,
    size: ADMIN_COMPETITION_PAGE_SIZE,
    keyword: keyword || undefined,
    activityType: activityType || undefined,
    category: category || undefined,
    publicationStatus: tab === 'ALL' ? undefined : tab,
  });
  const archive = useArchiveAdminCompetition();

  const rows = useMemo(
    () => list.data?.competitions.map((competition) => toAdminContestRow(competition, now)) ?? [],
    [list.data, now],
  );

  const openReview = (id: number) => {
    const competition = list.data?.competitions.find((item) => item.id === id);
    if (competition) setReviewTarget(competition);
  };

  const changeTab = (next: AdminContestTab) => {
    setTab(next);
    setPage(0);
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    archive.mutate(archiveTarget.id, {
      onSuccess: () => {
        setArchiveTarget(null);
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

        <View style={styles.filters}>
          <AdminSearchField
            value={keywordInput}
            onChangeText={setKeywordInput}
            placeholder="공모전 이름이나 주최 기관으로 찾기"
          />
          <View style={styles.filter}>
            <Text variant="caption" color="textBody" style={styles.filterLabel}>
              활동 유형
            </Text>
            <AdminSelect
              label="활동 유형"
              value={activityType}
              options={ACTIVITY_OPTIONS}
              onChange={(value) => {
                setActivityType(value);
                setPage(0);
              }}
            />
          </View>
          <View style={styles.filter}>
            <Text variant="caption" color="textBody" style={styles.filterLabel}>
              분야
            </Text>
            <AdminSelect
              label="분야"
              value={category}
              options={CATEGORY_SELECT_OPTIONS}
              onChange={(value) => {
                setCategory(value);
                setPage(0);
              }}
            />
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
            <AdminContestTable
              rows={rows}
              onReview={openReview}
              onEdit={(id) =>
                router.navigate({ pathname: '/admin/contests/[id]/edit', params: { id } })
              }
              onArchive={setArchiveTarget}
            />
            <AdminPagination page={page} totalPages={list.data.totalPages} onChange={setPage} />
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
    gap: space[2],
    paddingHorizontal: space[5],
    paddingVertical: space[4],
  },
  filter: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  filterLabel: { fontWeight: '700' },
  empty: { alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  stale: { opacity: 0.6 },
});

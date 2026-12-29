import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PROFILE_REPORT_PAGE_SIZE, useProfileReports, type ProfileReportStatus } from '@/api/admin';
import { getApiErrorMessage } from '@/api/errors';
import { ErrorView, LoadingView, Text, Toast, useToast } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { AdminPageHeader } from '../AdminPageHeader';
import { AdminPagination } from '../ui/AdminPagination';
import { ProfileReportDetailPanel } from './ProfileReportDetailPanel';
import { ProfileReportTable, ProfileReportTabs } from './ProfileReportList';
import { toProfileReportRow } from './profileReportModel';

export function AdminProfileReportsScreen() {
  const [status, setStatus] = useState<ProfileReportStatus>('PENDING');
  const [page, setPage] = useState(0);
  // 고른 신고. 고르지 않았으면 목록의 첫 신고를 보여줘요
  const [pickedId, setPickedId] = useState<number | null>(null);
  const { show: showToast, props: toastProps } = useToast();

  const list = useProfileReports({ status, page, size: PROFILE_REPORT_PAGE_SIZE });
  const rows = useMemo(() => list.data?.reports.map(toProfileReportRow) ?? [], [list.data]);
  const selectedId = pickedId ?? rows[0]?.id ?? null;

  const changeStatus = (next: ProfileReportStatus) => {
    setStatus(next);
    setPage(0);
    setPickedId(null);
  };
  const changePage = (next: number) => {
    setPage(next);
    setPickedId(null);
  };

  return (
    <>
      <AdminPageHeader
        title="프로필 신고"
        description="신고가 들어온 순간의 프로필을 보고, 처리하거나 기각해요."
      />

      <View style={styles.layout}>
        <View style={styles.listCard}>
          <ProfileReportTabs value={status} onChange={changeStatus} />

          {list.isPending ? (
            <LoadingView variant="section" accessibilityLabel="신고 목록을 불러오는 중" />
          ) : list.isError ? (
            <ErrorView
              variant="section"
              title="신고 목록을 불러오지 못했어요"
              body={getApiErrorMessage(list.error) ?? '잠시 후 다시 시도해주세요.'}
              onRetry={() => void list.refetch()}
            />
          ) : rows.length === 0 ? (
            <View style={styles.empty}>
              <Text variant="body" color="textMuted">
                이 상태의 신고는 없어요.
              </Text>
            </View>
          ) : (
            <View style={list.isPlaceholderData && styles.stale}>
              <ProfileReportTable rows={rows} selectedId={selectedId} onSelect={setPickedId} />
              <AdminPagination
                page={page}
                totalPages={list.data.totalPages}
                onChange={changePage}
              />
            </View>
          )}
        </View>

        {selectedId !== null ? (
          <ProfileReportDetailPanel
            key={selectedId}
            reportId={selectedId}
            onReviewed={(decision) => {
              // 처리한 신고는 계속 보여줘요. 목록에서는 빠지지만 결과를 확인할 수 있어요
              setPickedId(selectedId);
              showToast(decision === 'ACTIONED' ? '신고를 처리했어요.' : '신고를 기각했어요.');
            }}
          />
        ) : null}
      </View>

      <Toast {...toastProps} bottom={32} />
    </>
  );
}

const styles = StyleSheet.create({
  layout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: space[4],
  },
  listCard: {
    flexGrow: 999,
    flexShrink: 1,
    flexBasis: 480,
    minWidth: 0,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    overflow: 'hidden',
    ...shadow.card,
  },
  empty: { alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  stale: { opacity: 0.6 },
});

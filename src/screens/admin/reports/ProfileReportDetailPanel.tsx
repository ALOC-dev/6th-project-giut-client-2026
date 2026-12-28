import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import {
  MAX_REVIEW_NOTE_LENGTH,
  useProfileReport,
  useReviewProfileReport,
  type ProfileReportDecision,
  type ProfileReportDetail,
} from '@/api/admin';
import { getApiErrorMessage } from '@/api/errors';
import { ErrorView, LoadingView, Text } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { formatKstFull } from '../adminDateTime';
import { toSafeUrl } from '../adminSafeUrl';
import { AdminField } from '../ui/AdminField';
import { AdminInput } from '../ui/AdminInput';
import {
  formatUserId,
  getReviewReportErrorMessage,
  REPORT_DECISIONS,
  REPORT_REASON_LABEL,
  REPORT_STATUS,
} from './profileReportModel';

// 오른쪽 신고 상세. reportId가 바뀌면 key로 새로 그려서 처리 입력을 비워요
export function ProfileReportDetailPanel({
  reportId,
  onReviewed,
}: {
  reportId: number;
  onReviewed: (decision: ProfileReportDecision) => void;
}) {
  const detail = useProfileReport(reportId);

  return (
    <View style={styles.panel} role="region" aria-label="신고 상세">
      {detail.isPending ? (
        <LoadingView variant="section" accessibilityLabel="신고 상세를 불러오는 중" />
      ) : detail.isError ? (
        <ErrorView
          variant="section"
          title="신고 상세를 불러오지 못했어요"
          body={getApiErrorMessage(detail.error) ?? '잠시 후 다시 시도해주세요.'}
          onRetry={() => void detail.refetch()}
        />
      ) : (
        <DetailBody report={detail.data} onReviewed={onReviewed} />
      )}
    </View>
  );
}

function DetailBody({
  report,
  onReviewed,
}: {
  report: ProfileReportDetail;
  onReviewed: (decision: ProfileReportDecision) => void;
}) {
  const status = REPORT_STATUS[report.status];
  const nickname = report.snapshotNickname?.trim() || '닉네임 없음';
  const bio = report.snapshotBio?.trim();
  const imageUrl = toSafeUrl(report.snapshotProfileImageUrl);

  return (
    <>
      <View style={styles.titleRow}>
        <Text variant="titleMd" role="heading" aria-level={2}>
          신고 #{report.id}
        </Text>
        <Text variant="caption" style={[styles.bold, { color: status.color }]}>
          {status.label}
        </Text>
      </View>

      <View style={styles.section}>
        <Text variant="caption" color="textMuted" style={styles.bold}>
          신고 당시 프로필
        </Text>
        <View style={styles.snapshot}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.avatar}
              accessibilityLabel="신고 당시 프로필 사진"
            />
          ) : null}
          <View style={styles.snapshotText}>
            <Text variant="label" style={styles.nickname}>
              {nickname}
            </Text>
            <Text variant="caption" color={bio ? 'textBody' : 'textMuted'} style={styles.bio}>
              {bio || '소개가 없어요.'}
            </Text>
            <Text variant="caption" color="textMuted" style={styles.small}>
              {formatUserId(report.reportedProfileUserId)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.facts}>
        <Fact label="사유" value={REPORT_REASON_LABEL[report.reason] ?? report.reason} />
        <Fact label="신고한 사람" value={formatUserId(report.reporterUserId)} />
        <Fact label="접수" value={formatKstFull(report.createdAt)} />
      </View>

      <View style={styles.section}>
        <Text variant="caption" color="textMuted" style={styles.bold}>
          신고 내용
        </Text>
        <Text variant="body" color={report.description?.trim() ? 'textBody' : 'textMuted'}>
          {report.description?.trim() || '적힌 내용이 없어요.'}
        </Text>
      </View>

      {report.status === 'PENDING' ? (
        <ReviewForm reportId={report.id} onReviewed={onReviewed} />
      ) : (
        <View style={styles.result}>
          <Text variant="caption" color="brandStrong" style={styles.bold}>
            {status.label} · {formatKstFull(report.reviewedAt)}
          </Text>
          <Text variant="caption" color="textBody" style={styles.resultNote}>
            {report.reviewNote?.trim() || '남긴 메모가 없어요.'}
          </Text>
          <Text variant="caption" color="textMuted">
            처리한 관리자 {report.reviewedByUserId ? `#${report.reviewedByUserId}` : '—'}
          </Text>
        </View>
      )}
    </>
  );
}

function ReviewForm({
  reportId,
  onReviewed,
}: {
  reportId: number;
  onReviewed: (decision: ProfileReportDecision) => void;
}) {
  const [decision, setDecision] = useState<ProfileReportDecision>('ACTIONED');
  const [note, setNote] = useState('');
  const review = useReviewProfileReport();
  const ready = note.trim().length > 0 && !review.isPending;
  const submitLabel =
    REPORT_DECISIONS.find((item) => item.value === decision)?.submit ?? '처리하기';

  const submit = () => {
    if (!ready) return;
    review.mutate(
      { reportId, status: decision, reviewNote: note },
      { onSuccess: () => onReviewed(decision) },
    );
  };

  return (
    <View style={styles.form}>
      <Text variant="label" style={styles.formTitle}>
        어떻게 처리할까요?
      </Text>
      <View style={styles.choices} role="radiogroup" aria-label="처리 결과">
        {REPORT_DECISIONS.map((item) => {
          const selected = item.value === decision;
          return (
            <Pressable
              key={item.value}
              role="radio"
              aria-checked={selected}
              onPress={() => {
                setDecision(item.value);
                review.reset();
              }}
              style={[styles.choice, selected && styles.choiceSelected]}
            >
              <Text variant="label" color={selected ? 'brandStrong' : 'textBody'}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AdminField label="처리 메모" right={`${note.length} / ${MAX_REVIEW_NOTE_LENGTH}`}>
        <AdminInput
          value={note}
          onChangeText={setNote}
          multiline
          minHeight={84}
          maxLength={MAX_REVIEW_NOTE_LENGTH}
          placeholder="어떻게 처리했는지, 왜 기각하는지 남겨 주세요"
          accessibilityLabel="처리 메모"
        />
      </AdminField>

      {review.isError ? (
        <Text variant="caption" color="danger" role="alert">
          {getReviewReportErrorMessage(review.error)}
        </Text>
      ) : null}

      <Pressable
        role="button"
        onPress={submit}
        disabled={!ready}
        style={[styles.submit, ready ? styles.submitReady : styles.submitOff]}
      >
        <Text variant="button" color={ready ? 'surface' : 'textFaint'}>
          {review.isPending ? '처리하는 중…' : submitLabel}
        </Text>
      </Pressable>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
      <Text variant="caption" color="ink" style={styles.bold}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 360,
    maxWidth: 420,
    gap: space[4.5],
    padding: space[5],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    ...shadow.card,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bold: { fontWeight: '700' },
  section: { gap: space[1.5] },
  snapshot: {
    flexDirection: 'row',
    gap: space[3],
    padding: space[3.5],
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSubtle,
  },
  avatar: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: color.lineSoft },
  snapshotText: { flex: 1, minWidth: 0, gap: space[1] },
  nickname: { fontWeight: '800' },
  bio: { lineHeight: 19 },
  small: { fontSize: 12 },
  facts: { gap: space[2] },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: space[3] },
  result: {
    gap: space[2],
    padding: space[3.5],
    borderRadius: radius.lg,
    backgroundColor: color.brandSoft,
  },
  resultNote: { lineHeight: 19 },
  form: {
    gap: space[2.5],
    paddingTop: space[4],
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
  },
  formTitle: { fontWeight: '800' },
  choices: { flexDirection: 'row', gap: space[2] },
  choice: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
  choiceSelected: { borderColor: color.brand, backgroundColor: color.brandTint },
  submit: {
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitReady: { backgroundColor: color.brand },
  submitOff: { backgroundColor: color.line },
});

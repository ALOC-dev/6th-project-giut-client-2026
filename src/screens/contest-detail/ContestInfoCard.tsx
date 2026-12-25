import { View } from 'react-native';

import { Press, Text } from '@/components/ui';
import { ACTIVITY_LABEL, CATEGORY_LABEL } from '@/screens/contests/contest';
import { PARTICIPATION_LABEL, type ContestDetailView } from '@/screens/contests/contestDetail';
import { formatDday, formatFullDate, formatPeriod } from '@/utils/date';
import { openExternalUrl } from '@/utils/link';

import { S } from './ContestInfoCard.styles';

type ContestInfoCardProps = {
  contest: ContestDetailView;
};

export function ContestInfoCard({ contest }: ContestInfoCardProps) {
  const applicationPeriod = contest.deadline
    ? contest.applyFrom
      ? formatPeriod(contest.applyFrom, contest.deadline)
      : `~ ${formatFullDate(contest.deadline)}`
    : contest.applyFrom
      ? `${formatFullDate(contest.applyFrom)} ~ 미정`
      : '접수 기간 미정';

  const rows: { label: string; content: React.ReactNode }[] = [];
  if (contest.targets.length > 0) {
    rows.push({
      label: '참여 대상',
      content: (
        <Text variant="caption" style={S.valueText}>
          {contest.targets.join(' · ')}
        </Text>
      ),
    });
  }
  if (contest.participationType) {
    rows.push({
      label: '참가 형태',
      content: (
        <Text variant="caption" style={S.valueText}>
          {PARTICIPATION_LABEL[contest.participationType]}
        </Text>
      ),
    });
  }
  if (contest.benefit) {
    rows.push({
      label: '활동 혜택',
      content: (
        <Text variant="caption" style={S.valueText}>
          {contest.benefit}
        </Text>
      ),
    });
  }
  if (contest.sourceUrl) {
    rows.push({
      label: '원문',
      content: (
        <View style={S.source}>
          <Press
            onPress={() => openExternalUrl(contest.sourceUrl)}
            accessibilityRole="link"
            accessibilityLabel="원문 보기"
            touchSize={20}
          >
            <Text variant="caption" color="brand" style={S.dday}>
              원문 보기 ↗
            </Text>
          </Press>
          {contest.sourceName ? (
            <Text variant="micro" color="textFaint">
              출처: {contest.sourceName}
            </Text>
          ) : null}
        </View>
      ),
    });
  }
  const hasDetails = rows.length > 0;

  return (
    <View style={S.card}>
      <View style={S.top}>
        <Text variant="caption" color="textMuted">
          #{ACTIVITY_LABEL[contest.activityType]} #{CATEGORY_LABEL[contest.category]}
        </Text>
        <Text variant="titleLg">{contest.title}</Text>
        <Text variant="caption" color="textSecondary" style={S.host}>
          {contest.org}
        </Text>
      </View>

      <InfoRow label="접수 기간" isLast={!hasDetails}>
        <Text variant="caption" style={S.valueText}>
          {applicationPeriod}{' '}
          {contest.deadline && (
            <Text variant="caption" color="brand" style={S.dday}>
              {formatDday(contest.deadline)}
            </Text>
          )}
        </Text>
      </InfoRow>

      {rows.map((row, index) => (
        <InfoRow key={row.label} label={row.label} isLast={index === rows.length - 1}>
          {row.content}
        </InfoRow>
      ))}
    </View>
  );
}

type InfoRowProps = {
  label: string;
  isLast?: boolean;
  children: React.ReactNode;
};

function InfoRow({ label, isLast, children }: InfoRowProps) {
  return (
    <View style={[S.row, isLast && S.rowLast]}>
      <Text variant="caption" color="textMuted" style={S.label}>
        {label}
      </Text>
      <View style={S.value}>{children}</View>
    </View>
  );
}

import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import {
  ACTIVITY_LABEL,
  ACTIVITY_TABS,
  CATEGORY_LABEL,
  CATEGORY_OPTIONS,
} from '@/screens/contests/contest';
import { space } from '@/theme';

import { AdminDateTimeInput } from '../ui/AdminDateTimeInput';
import { AdminField } from '../ui/AdminField';
import { AdminInput } from '../ui/AdminInput';
import { AdminSelect } from '../ui/AdminSelect';
import { ContestLinksEditor } from './ContestLinksEditor';
import { MAX_CONTEST_LINKS, type ContestForm, type ContestFormErrors } from './contestForm';

const ACTIVITY_OPTIONS = [...ACTIVITY_TABS, 'NOT_ACTIVITY' as const].map((value) => ({
  value,
  label: ACTIVITY_LABEL[value],
}));
const CATEGORY_SELECT_OPTIONS = CATEGORY_OPTIONS.map((value) => ({
  value,
  label: CATEGORY_LABEL[value],
}));

// 공모전 입력 항목 묶음 (검토 창, 등록·수정 화면에서 같이 써요)
// withLinks가 false면 링크 칸을 빼요 (등록·수정 화면은 링크를 따로 카드로 그려요)
export function ContestFormFields({
  form,
  errors,
  onChange,
  withLinks = true,
}: {
  form: ContestForm;
  errors: ContestFormErrors;
  onChange: (patch: Partial<ContestForm>) => void;
  withLinks?: boolean;
}) {
  return (
    <>
      <AdminField label="제목" required error={errors.title}>
        <AdminInput
          value={form.title}
          onChangeText={(title) => onChange({ title })}
          maxLength={200}
          placeholder="공모전 이름을 그대로 적어 주세요"
          invalid={Boolean(errors.title)}
          accessibilityLabel="제목"
        />
      </AdminField>

      <View style={styles.row}>
        <AdminField label="활동 유형" style={styles.half}>
          <AdminSelect
            label="활동 유형"
            value={form.activityType}
            options={ACTIVITY_OPTIONS}
            placeholder="선택 안 함"
            width="100%"
            height={42}
            onChange={(activityType) => onChange({ activityType })}
          />
        </AdminField>
        <AdminField label="분야" required error={errors.category} style={styles.half}>
          <AdminSelect
            label="분야"
            value={form.category}
            options={CATEGORY_SELECT_OPTIONS}
            placeholder="선택"
            width="100%"
            height={42}
            invalid={Boolean(errors.category)}
            onChange={(category) => onChange({ category })}
          />
        </AdminField>
      </View>

      <View style={styles.row}>
        <AdminField label="주최 기관" error={errors.hostOrganization} style={styles.half}>
          <AdminInput
            value={form.hostOrganization}
            onChangeText={(hostOrganization) => onChange({ hostOrganization })}
            maxLength={150}
            invalid={Boolean(errors.hostOrganization)}
            accessibilityLabel="주최 기관"
          />
        </AdminField>
        <AdminField label="총 상금 (원)" error={errors.totalPrizeAmount} style={styles.half}>
          <AdminInput
            value={form.totalPrizeAmount}
            onChangeText={(totalPrizeAmount) => onChange({ totalPrizeAmount })}
            inputMode="numeric"
            placeholder="예: 5000000"
            invalid={Boolean(errors.totalPrizeAmount)}
            accessibilityLabel="총 상금"
          />
        </AdminField>
      </View>

      <View style={styles.periodBlock}>
        <View style={styles.row}>
          <AdminField label="접수 시작" style={styles.half}>
            <AdminDateTimeInput
              label="접수 시작"
              value={form.applicationStartAt}
              invalid={Boolean(errors.period)}
              onChange={(applicationStartAt) => onChange({ applicationStartAt })}
            />
          </AdminField>
          <AdminField label="접수 마감" style={styles.half}>
            <AdminDateTimeInput
              label="접수 마감"
              value={form.applicationEndAt}
              invalid={Boolean(errors.period)}
              onChange={(applicationEndAt) => onChange({ applicationEndAt })}
            />
          </AdminField>
        </View>
        {errors.period ? <ErrorLine message={errors.period} /> : null}
      </View>

      <AdminField label="참가 대상">
        <AdminInput
          value={form.targetParticipants}
          onChangeText={(targetParticipants) => onChange({ targetParticipants })}
          multiline
          minHeight={64}
          maxLength={3000}
          placeholder="예: 전국 대학(원)생 개인 또는 팀(최대 4인)"
          accessibilityLabel="참가 대상"
        />
      </AdminField>

      <AdminField label="요약" required error={errors.summary}>
        <AdminInput
          value={form.summary}
          onChangeText={(summary) => onChange({ summary })}
          multiline
          minHeight={126}
          maxLength={10000}
          invalid={Boolean(errors.summary)}
          accessibilityLabel="요약"
        />
      </AdminField>

      <AdminField label="시상 내역">
        <AdminInput
          value={form.prizeInfo}
          onChangeText={(prizeInfo) => onChange({ prizeInfo })}
          multiline
          minHeight={84}
          maxLength={3000}
          placeholder="예: 대상 1팀 300만 원, 최우수상 2팀 각 100만 원"
          accessibilityLabel="시상 내역"
        />
      </AdminField>

      {withLinks ? (
        <AdminField
          label="링크"
          required
          right={`${form.links.length} / ${MAX_CONTEST_LINKS}`}
          error={errors.links}
        >
          <ContestLinksEditor
            links={form.links}
            invalid={Boolean(errors.links)}
            onChange={(links) => onChange({ links })}
          />
        </AdminField>
      ) : null}
    </>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <Text variant="caption" color="danger" role="alert">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[3] },
  half: { flex: 1, minWidth: 0 },
  periodBlock: { gap: space[1.5] },
});

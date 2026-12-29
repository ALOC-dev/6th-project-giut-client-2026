import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useReviewAdminCompetition, type AdminCompetition, type ReviewDecision } from '@/api/admin';
import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { AdminDrawer } from '../ui/AdminDrawer';
import { AdminField } from '../ui/AdminField';
import { AdminInput } from '../ui/AdminInput';
import { ContestFormFields } from './ContestFormFields';
import {
  hasContestFormErrors,
  isContestFormChanged,
  toContestForm,
  toUpsertRequest,
  validateContestForm,
  type ContestForm,
  type ContestFormErrors,
} from './contestForm';

const MAX_REASON_LENGTH = 1000;

export function getReviewErrorMessage(error: unknown): string {
  const status = getApiErrorStatus(error);
  if (status === 409) {
    return getApiErrorMessage(error) ?? '이미 처리됐거나 다른 공모전과 링크가 겹쳐요.';
  }
  if (status === 404) return '공모전을 찾을 수 없어요. 목록을 새로 고쳐주세요.';
  if (status === null) return '인터넷 연결을 확인하고 다시 시도해주세요.';
  return getApiErrorMessage(error) ?? '잠시 후 다시 시도해주세요.';
}

// 검토 대기 공모전을 확인·수정하고 승인(게시) 또는 반려해요
// competition이 바뀌면 key로 새로 그려서 폼을 처음 값으로 되돌려요
export function AdminContestReviewDrawer({
  competition,
  onClose,
  onDone,
}: {
  competition: AdminCompetition;
  onClose: () => void;
  onDone: (decision: ReviewDecision) => void;
}) {
  const [initial] = useState(() => toContestForm(competition));
  const [form, setForm] = useState<ContestForm>(initial);
  const [errors, setErrors] = useState<ContestFormErrors>({});
  const [decision, setDecision] = useState<ReviewDecision>('APPROVE');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const review = useReviewAdminCompetition();

  const change = (patch: Partial<ContestForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    review.reset();
  };

  const submit = () => {
    if (review.isPending) return;

    if (decision === 'REJECT') {
      if (!reason.trim()) {
        setReasonError('반려 사유를 입력해주세요.');
        return;
      }
      setReasonError(null);
      review.mutate(
        { competitionId: competition.id, decision, reason },
        { onSuccess: () => onDone(decision) },
      );
      return;
    }

    const nextErrors = validateContestForm(form);
    setErrors(nextErrors);
    if (hasContestFormErrors(nextErrors)) return;

    review.mutate(
      {
        competitionId: competition.id,
        decision,
        // 고친 게 있으면 먼저 저장해요. 검토 전이라 게시 상태는 DRAFT 그대로 보내요
        changes: isContestFormChanged(initial, form) ? toUpsertRequest(form, 'DRAFT') : undefined,
      },
      { onSuccess: () => onDone(decision) },
    );
  };

  const formInvalid = hasContestFormErrors(errors);
  const submitLabel = decision === 'APPROVE' ? '승인하고 게시하기' : '반려하기';

  return (
    <AdminDrawer
      visible
      title={`검토 대기 · #${competition.id}`}
      onClose={review.isPending ? () => {} : onClose}
      footer={
        <>
          {review.isError ? (
            <Text variant="caption" color="danger" role="alert">
              {getReviewErrorMessage(review.error)}
            </Text>
          ) : formInvalid && decision === 'APPROVE' ? (
            <Text variant="caption" color="danger" role="alert">
              입력한 내용을 다시 확인해주세요.
            </Text>
          ) : null}
          <Pressable
            role="button"
            onPress={submit}
            disabled={review.isPending}
            style={[
              styles.submit,
              { backgroundColor: decision === 'APPROVE' ? color.brand : color.danger },
              review.isPending && styles.pending,
            ]}
          >
            <Text variant="button" color="surface">
              {review.isPending ? '처리하는 중…' : submitLabel}
            </Text>
          </Pressable>
        </>
      }
    >
      <ContestFormFields form={form} errors={errors} onChange={change} />

      <View style={styles.divider} />

      <Text variant="label">게시할까요?</Text>
      <View style={styles.choices} role="radiogroup" aria-label="검토 결과">
        <Choice
          label="승인하고 게시"
          selected={decision === 'APPROVE'}
          onPress={() => {
            setDecision('APPROVE');
            review.reset();
          }}
        />
        <Choice
          label="반려"
          selected={decision === 'REJECT'}
          onPress={() => {
            setDecision('REJECT');
            review.reset();
          }}
        />
      </View>

      {decision === 'REJECT' ? (
        <AdminField
          label="반려 사유"
          right={`${reason.length} / ${MAX_REASON_LENGTH}`}
          error={reasonError ?? undefined}
        >
          <AdminInput
            value={reason}
            onChangeText={(text) => {
              setReason(text);
              if (text.trim()) setReasonError(null);
            }}
            multiline
            minHeight={84}
            maxLength={MAX_REASON_LENGTH}
            placeholder="왜 게시하지 않는지 남겨 주세요"
            invalid={Boolean(reasonError)}
            accessibilityLabel="반려 사유"
          />
        </AdminField>
      ) : null}
    </AdminDrawer>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <Text variant="label" color={selected ? 'brandStrong' : 'ink'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, backgroundColor: color.lineSoft, marginVertical: space[2] },
  choices: { flexDirection: 'row', gap: space[2] },
  choice: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceSelected: { borderColor: color.brand, backgroundColor: color.brandTint },
  submit: {
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pending: { opacity: 0.6 },
});

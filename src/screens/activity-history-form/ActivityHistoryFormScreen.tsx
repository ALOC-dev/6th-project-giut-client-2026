import { usePreventRemove } from 'expo-router';
import { CaretLeftIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ActivityHistoryRequest } from '@/api/activity-history';

import { Button, Press, Text } from '@/components/ui';
// profile-edit 묶음(index)은 제스처 라이브러리까지 불러와서 파일을 바로 불러와요
import { confirmLeave } from '@/screens/profile-edit/confirmLeave';
import { FormField } from '@/screens/profile-edit/FormField';
import { color, shadow, space } from '@/theme';

import {
  canSubmitActivityHistory,
  changeCategory,
  changeEndMonth,
  changeStartMonth,
  createEmptyActivityHistoryForm,
  hasActivityHistoryInput,
  isSingleMonthCategory,
  MAX_ACTIVITY_TEXT_LENGTH,
  toActivityHistoryRequest,
  type ActivityHistoryForm,
} from './activityHistoryForm';
import { ActivityTextInput } from './ActivityTextInput';
import { CategoryField } from './CategoryField';
import { MonthField } from './MonthField';
import { MonthPickerSheet } from './MonthPickerSheet';

const LEAVE_TEXT = {
  title: '활동 이력 작성을 그만둘까요?',
  message: '입력한 내용은 저장되지 않아요',
  cancel: '계속 작성',
};

type ActivityHistoryFormScreenProps = {
  title: string; // 예: 활동 이력 추가
  submitLabel: string; // 예: 추가하기
  onBack: () => void; // 뒤로 가기(<). 입력한 게 있으면 화면이 나가기 확인 창을 먼저 띄워요
  // 추가 요청만 해요. 성공하면 onDone으로 화면을 닫아요
  onSubmit: (request: ActivityHistoryRequest) => Promise<void>;
  onDone: () => void;
};

// 활동 이력 추가 화면. 입력은 화면 안에서만 바뀌고, 아래 버튼을 눌러야 보내요
export function ActivityHistoryFormScreen({
  title,
  submitLabel,
  onBack,
  onSubmit,
  onDone,
}: ActivityHistoryFormScreenProps) {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState(createEmptyActivityHistoryForm);
  const update = (change: Partial<ActivityHistoryForm>) =>
    setForm((current) => ({ ...current, ...change }));
  const canSubmit = canSubmitActivityHistory(form);
  const singleMonth = isSingleMonthCategory(form.category);

  // 지금 열린 연·월 고르기 (시작 날짜 / 종료 날짜)
  const [monthPicking, setMonthPicking] = useState<'start' | 'end' | null>(null);

  const [submitting, setSubmitting] = useState(false);
  // 화면이 다시 그려지기 전에 연달아 눌러도 막을 수 있게 ref로도 들고 있어요
  const submittingRef = useRef(false);

  // 입력한 게 있으면 뒤로 가기 버튼, 스와이프, 안드로이드 뒤로 가기 모두 확인 창을 먼저 띄워요
  // 추가 중에는 확인 창 없이 나가지 못하게 막아요. 먼저 닫힌 뒤 추가가 끝나면 이전 화면까지 닫히기 때문이에요
  // (추가는 입력을 다 채워야 할 수 있어서, 추가 중에는 항상 막는 중이에요)
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(
    hasActivityHistoryInput(form) && !leaving,
    ({ repeat }) => {
      if (submittingRef.current) return;
      confirmLeave(() => {
        setLeaving(true);
        repeat();
      }, LEAVE_TEXT);
    },
  );

  const handleSubmit = async () => {
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit(toActivityHistoryRequest(form));
    } catch {
      // 실패하면 입력은 그대로 두고 다시 누를 수 있게 해요
      submittingRef.current = false;
      setSubmitting(false);
      Alert.alert('추가하지 못했어요', '잠시 후 다시 시도해 주세요');
      return;
    }
    // 추가에 성공했을 때만 확인 창 없이 나가요
    submittingRef.current = false;
    setSubmitting(false);
    setLeaving(true);
    disablePrevention();
    onDone();
  };

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onBack}
          disabled={submitting}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          accessibilityState={{ disabled: submitting }}
          style={S.backButton}
        >
          <CaretLeftIcon size={24} color={color.ink} />
        </Press>
        <Text variant="titleSm" accessibilityRole="header" numberOfLines={1} style={S.title}>
          {title}
        </Text>
        {/* 제목을 가운데에 두려고 뒤로 가기 버튼만큼 비워요 */}
        <View style={S.backButton} />
      </View>

      {/* iOS는 키보드 높이만큼 아래를 비워요. 안드로이드는 화면이 알아서 줄어들어요 */}
      <KeyboardAvoidingView style={S.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={S.content} keyboardShouldPersistTaps="handled">
          <FormField label="카테고리">
            <CategoryField
              value={form.category}
              onChange={(category) => setForm((current) => changeCategory(current, category))}
            />
          </FormField>

          <FormField label="제목">
            <ActivityTextInput
              value={form.title}
              onChangeText={(value) => update({ title: value })}
              maxLength={MAX_ACTIVITY_TEXT_LENGTH}
              label="제목"
              placeholder="활동 이름을 입력해주세요"
            />
          </FormField>

          <FormField label="주최 기관">
            <ActivityTextInput
              value={form.organization}
              onChangeText={(value) => update({ organization: value })}
              maxLength={MAX_ACTIVITY_TEXT_LENGTH}
              label="주최 기관"
              placeholder="기관이나 단체 이름을 입력해주세요"
            />
          </FormField>

          <View style={S.months}>
            <View style={S.month}>
              <FormField label="시작 날짜">
                <MonthField
                  label="시작 날짜"
                  value={form.startMonth}
                  onPress={() => setMonthPicking('start')}
                />
              </FormField>
            </View>
            <View style={S.month}>
              <FormField label="종료 날짜">
                {/* 수상, 자격증은 시작 날짜와 같아서 고를 수 없어요 */}
                <MonthField
                  label="종료 날짜"
                  value={form.endMonth}
                  disabled={singleMonth}
                  onPress={() => setMonthPicking('end')}
                />
              </FormField>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[S.bottomBar, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
        <Button
          label={submitLabel}
          disabled={!canSubmit}
          loading={submitting}
          onPress={() => void handleSubmit()}
          // 파란 그림자는 버튼이 파란색일 때만 (꺼진 회색 버튼에는 없음)
          style={canSubmit && S.submitButton}
        />
      </View>

      <MonthPickerSheet
        visible={monthPicking !== null}
        title={monthPicking === 'end' ? '종료 날짜 선택' : '시작 날짜 선택'}
        value={monthPicking === 'end' ? form.endMonth : form.startMonth}
        minMonth={monthPicking === 'end' ? form.startMonth : null}
        onSelect={(month) =>
          setForm((current) =>
            monthPicking === 'end'
              ? changeEndMonth(current, month)
              : changeStartMonth(current, month),
          )
        }
        onClose={() => setMonthPicking(null)}
      />
    </View>
  );
}

const BACK_BUTTON_SIZE = 44;

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  body: {
    flex: 1,
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
  },
  backButton: {
    width: BACK_BUTTON_SIZE,
    height: BACK_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingTop: space[4],
    paddingHorizontal: space[5],
    paddingBottom: space[8],
    gap: space[6],
  },
  months: {
    flexDirection: 'row',
    gap: space[2],
  },
  month: {
    flex: 1,
    minWidth: 0,
  },
  bottomBar: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
    backgroundColor: color.surface,
  },
  submitButton: {
    ...shadow.brand,
  },
});

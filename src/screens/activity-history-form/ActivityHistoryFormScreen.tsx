import { usePreventRemove } from 'expo-router';
import { CaretLeftIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Press, Text } from '@/components/ui';
// profile-edit 묶음(index)은 제스처 라이브러리까지 불러와서 파일을 바로 불러와요
import { confirmLeave } from '@/screens/profile-edit/confirmLeave';
import { FormField } from '@/screens/profile-edit/FormField';
import { color, shadow, space } from '@/theme';

import { ActivityTextInput } from './ActivityTextInput';
import {
  canSubmitActivityHistory,
  changeCategory,
  createEmptyActivityHistoryForm,
  hasActivityHistoryInput,
  isSingleMonthCategory,
  MAX_ACTIVITY_TEXT_LENGTH,
  type ActivityHistoryForm,
} from './activityHistoryForm';
import { CategoryField } from './CategoryField';
import { MonthField } from './MonthField';

const LEAVE_TEXT = {
  title: '활동 이력 작성을 그만둘까요?',
  message: '입력한 내용은 저장되지 않아요',
  cancel: '계속 작성',
};

type ActivityHistoryFormScreenProps = {
  title: string; // 예: 활동 이력 추가
  submitLabel: string; // 예: 추가하기
  onBack: () => void; // 뒤로 가기(<). 입력한 게 있으면 화면이 나가기 확인 창을 먼저 띄워요
};

// 활동 이력 추가 화면. 입력은 화면 안에서만 바뀌고, 아래 버튼을 눌러야 보내요
export function ActivityHistoryFormScreen({
  title,
  submitLabel,
  onBack,
}: ActivityHistoryFormScreenProps) {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState(createEmptyActivityHistoryForm);
  const update = (change: Partial<ActivityHistoryForm>) =>
    setForm((current) => ({ ...current, ...change }));
  const canSubmit = canSubmitActivityHistory(form);
  const singleMonth = isSingleMonthCategory(form.category);

  // 입력한 게 있으면 뒤로 가기 버튼, 스와이프, 안드로이드 뒤로 가기 모두 확인 창을 먼저 띄워요
  const [leaving, setLeaving] = useState(false);
  usePreventRemove(hasActivityHistoryInput(form) && !leaving, ({ repeat }) => {
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    }, LEAVE_TEXT);
  });

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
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
                {/* TODO: 연·월 선택 바텀시트 연결 */}
                <MonthField label="시작 날짜" value={form.startMonth} onPress={() => undefined} />
              </FormField>
            </View>
            <View style={S.month}>
              <FormField label="끝 날짜">
                {/* 수상, 자격증은 시작 날짜와 같아서 고를 수 없어요 */}
                <MonthField
                  label="끝 날짜"
                  value={form.endMonth}
                  disabled={singleMonth}
                  onPress={() => undefined}
                />
              </FormField>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[S.bottomBar, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
        {/* TODO: 추가 API 연결 */}
        <Button
          label={submitLabel}
          disabled={!canSubmit}
          onPress={() => undefined}
          // 파란 그림자는 버튼이 파란색일 때만 (꺼진 회색 버튼에는 없음)
          style={canSubmit && S.submitButton}
        />
      </View>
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

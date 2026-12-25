import { usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CreateProfileReportRequest, ProfileReportReason } from '@/api/profile';
import { DetailHeader } from '@/components/header/DetailHeader';
import { Button, Press, Text } from '@/components/ui';
import { confirmLeave, CountedTextArea } from '@/screens/profile-edit';
import { color, space } from '@/theme';

import { MAX_REPORT_DESCRIPTION_LENGTH, REPORT_REASONS } from './reasons';

// 이미 검토 중인 신고가 있으면 'already-reported'. 다시 시도하면 될 수 있는 실패는 던져요
export type ProfileReportResult = 'submitted' | 'already-reported';

const LEAVE_TEXT = {
  title: '신고를 그만둘까요?',
  message: '입력한 내용은 저장되지 않아요',
  cancel: '계속 작성',
};

type ProfileReportScreenProps = {
  onSubmit: (request: CreateProfileReportRequest) => Promise<ProfileReportResult>;
  onDone: () => void; // 신고를 마치고 프로필 화면으로 돌아가요
};

// 프로필 신고. 사유를 하나 고르고, 필요하면 추가 설명을 적어요
export function ProfileReportScreen({ onSubmit, onDone }: ProfileReportScreenProps) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ProfileReportReason>();
  const [description, setDescription] = useState('');

  // 신고를 보내는 중. state는 버튼 모양(로딩)용이고, 빠른 두 번 누름은 ref로 막아요
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // 입력한 게 있으면 나가기 전에 확인해요. 보내는 중에는 나가지 못하게 막아요
  const [leaving, setLeaving] = useState(false);
  const hasInput = reason !== undefined || description.trim().length > 0;
  const disablePrevention = usePreventRemove(submitting || (hasInput && !leaving), ({ repeat }) => {
    if (submittingRef.current) return;
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    }, LEAVE_TEXT);
  });

  const finish = () => {
    setLeaving(true);
    disablePrevention();
    onDone();
  };

  const handleSubmit = async () => {
    if (!reason || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await onSubmit({ reason, description: description.trim() || null });
      const [title, message] =
        result === 'submitted'
          ? ['신고가 접수됐어요', '검토한 뒤 조치할게요.']
          : ['이미 신고한 프로필이에요', '검토가 끝나면 다시 신고할 수 있어요.'];
      Alert.alert(title, message, [{ text: '확인', onPress: finish }], { cancelable: false });
    } catch {
      Alert.alert('신고하지 못했어요', '잠시 후 다시 시도해 주세요');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={S.screen}>
      <DetailHeader title="프로필 신고" background="surface" />

      {/* iOS는 키보드가 올라오면 신고하기 버튼도 키보드 위로 같이 올라가요 */}
      <KeyboardAvoidingView style={S.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={S.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={S.field}>
            <Text variant="label" color="textBody">
              신고 사유를 골라 주세요
            </Text>
            <View style={S.reasons} accessibilityRole="radiogroup">
              {REPORT_REASONS.map((option) => {
                const selected = option.key === reason;
                return (
                  <Press
                    key={option.key}
                    onPress={() => setReason(option.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={option.label}
                    scaleOnPress={false}
                    style={[S.reason, selected && S.reasonSelected]}
                  >
                    <Text variant="body">{option.label}</Text>
                  </Press>
                );
              })}
            </View>
          </View>

          <View style={S.field}>
            <Text variant="label" color="textBody">
              추가 설명 (선택)
            </Text>
            <CountedTextArea
              value={description}
              onChangeText={setDescription}
              maxLength={MAX_REPORT_DESCRIPTION_LENGTH}
              label="추가 설명"
              placeholder="자세히 적어 주시면 검토에 도움이 돼요"
            />
          </View>
        </ScrollView>

        <View style={[S.footer, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
          <Button
            label="신고하기"
            disabled={!reason}
            loading={submitting}
            onPress={() => void handleSubmit()}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  body: {
    flex: 1,
  },
  content: {
    paddingTop: space[4],
    paddingHorizontal: space[5],
    paddingBottom: space[6],
    gap: space[6],
  },
  field: {
    gap: space[2],
  },
  // 상자 없이 한 줄씩 나열해요. 글자는 위 제목과 같은 왼쪽 선에 맞추고,
  // 고른 줄의 회색 배경은 화면 양 끝까지 채워요 (내용 여백만큼 밖으로 늘리고 안쪽 여백으로 글자 위치를 맞춰요)
  reasons: {
    marginHorizontal: -space[5],
  },
  reason: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: space[5],
  },
  reasonSelected: {
    backgroundColor: color.surfaceMuted,
  },
  footer: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
  },
});

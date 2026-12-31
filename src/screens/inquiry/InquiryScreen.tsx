import { usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/header/DetailHeader';
import { Button, Text } from '@/components/ui';
import { confirmLeave, CountedTextArea } from '@/screens/profile-edit';
import { color, space } from '@/theme';

import { getInquiryErrorText } from './inquiryErrors';

const LEAVE_TEXT = {
  title: '문의를 그만둘까요?',
  message: '입력한 내용은 저장되지 않아요',
  cancel: '계속 작성',
};

type InquiryScreenProps = {
  maxLength: number;
  onSubmit: (content: string) => Promise<void>; // 실패하면 에러를 던져요
  onDone: () => void; // 문의를 마치고 이전 화면으로 돌아가요
};

// 문의하기. 앱을 쓰다 겪은 문제를 글로 적어 보내요
export function InquiryScreen({ maxLength, onSubmit, onDone }: InquiryScreenProps) {
  const insets = useSafeAreaInsets();
  const [content, setContent] = useState('');
  const trimmed = content.trim();

  // 보내는 중. state는 버튼 모양(로딩)용이고, 빠른 두 번 누름은 ref로 막아요
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // 입력한 게 있으면 나가기 전에 확인해요. 보내는 중에는 나가지 못하게 막아요
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(
    submitting || (trimmed.length > 0 && !leaving),
    ({ repeat }) => {
      if (submittingRef.current) return;
      confirmLeave(() => {
        setLeaving(true);
        repeat();
      }, LEAVE_TEXT);
    },
  );

  const finish = () => {
    setLeaving(true);
    disablePrevention();
    onDone();
  };

  const handleSubmit = async () => {
    if (!trimmed || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit(trimmed);
      Alert.alert(
        '문의가 접수됐어요',
        '보내 주신 내용을 확인할게요.',
        [{ text: '확인', onPress: finish }],
        { cancelable: false },
      );
    } catch (error) {
      // 적은 내용은 그대로 남아 있어서 다시 보낼 수 있어요
      const { title, message } = getInquiryErrorText(error);
      Alert.alert(title, message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={S.screen}>
      <DetailHeader title="문의하기" background="surface" />

      {/* iOS는 키보드가 올라오면 보내기 버튼도 키보드 위로 같이 올라가요 */}
      <KeyboardAvoidingView style={S.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={S.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text variant="label" color="textBody">
            어떤 문제가 있었나요?
          </Text>
          <CountedTextArea
            value={content}
            onChangeText={setContent}
            maxLength={maxLength}
            label="문의 내용"
            placeholder="어떤 화면에서 무엇을 했을 때 생긴 문제인지 적어 주세요"
          />
          <Text variant="caption" color="textMuted">
            문제를 확인할 수 있게 앱 버전과 기기 정보를 함께 보내요
          </Text>
        </ScrollView>

        <View style={[S.footer, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
          <Button
            label="보내기"
            disabled={!trimmed}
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
    gap: space[2],
  },
  footer: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
  },
});

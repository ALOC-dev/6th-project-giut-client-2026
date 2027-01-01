import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { LockIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { color, layout, radius, space } from '@/theme';

import { openStudentVerify } from './openStudentVerify';

const DIALOG_WIDTH = 310;

let openDialog: (() => void) | null = null;

// 잠긴 버튼을 눌렀을 때 학생 인증이 필요하다고 알려요
export function showVerifyRequired() {
  openDialog?.();
}

// 로그인한 화면들 위에 하나만 두는 안내 창
export function VerifyRequiredHost() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const open = () => setVisible(true);
    openDialog = open;
    return () => {
      if (openDialog === open) openDialog = null;
    };
  }, []);

  const close = () => setVisible(false);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <View style={S.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <View style={S.card} accessibilityViewIsModal>
          <LockIcon size={32} />
          <Text variant="titleMd" accessibilityRole="header" style={S.title}>
            학생 인증이 필요해요
          </Text>
          <Text variant="body" color="textMuted" style={S.body}>
            학생 인증을 마치면 이용할 수 있어요
          </Text>
          <View style={S.buttons}>
            <Press onPress={close} accessibilityRole="button" style={[S.button, S.cancel]}>
              <Text variant="bodyStrong" color="textMuted">
                닫기
              </Text>
            </Press>
            <Press
              onPress={() => {
                close();
                openStudentVerify();
              }}
              accessibilityRole="button"
              style={[S.button, S.confirm]}
            >
              <Text variant="bodyStrong" color="surface">
                학생 인증하기
              </Text>
            </Press>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const S = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[5],
    backgroundColor: color.overlayDim,
  },
  card: {
    width: DIALOG_WIDTH,
    maxWidth: '100%',
    alignItems: 'center',
    paddingTop: space[6],
    paddingHorizontal: space[5],
    paddingBottom: space[4.5],
    borderRadius: radius['2xl'],
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
  title: { marginTop: space[3], textAlign: 'center' },
  body: { marginTop: space[2], textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: space[2], marginTop: space[5] },
  button: {
    flex: 1,
    minHeight: layout.minimumTouchTargetSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  cancel: { backgroundColor: color.surfaceSunken },
  confirm: { backgroundColor: color.brand },
});

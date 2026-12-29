import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

type AdminConfirmDialogProps = {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  // 확인 버튼만 막을 때 (예: 지울 것이 0개)
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// 되돌리기 어려운 작업 전에 한 번 더 묻는 창 (삭제 등)
export function AdminConfirmDialog({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = '그만두기',
  tone = 'danger',
  loading = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
}: AdminConfirmDialogProps) {
  return (
    // 처리 중에는 Esc(웹)·뒤로 가기로도 닫히지 않게 해요
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onCancel}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={loading ? undefined : onCancel} />
        <View style={styles.card} role="alertdialog" aria-label={title}>
          <Text variant="titleLg">{title}</Text>
          <Text variant="body" color="textSecondary">
            {description}
          </Text>
          <View style={styles.buttons}>
            <Pressable
              role="button"
              onPress={onCancel}
              disabled={loading}
              style={[styles.button, styles.cancel]}
            >
              <Text variant="label">{cancelLabel}</Text>
            </Pressable>
            <Pressable
              role="button"
              onPress={onConfirm}
              disabled={loading || confirmDisabled}
              style={[
                styles.button,
                { backgroundColor: tone === 'danger' ? color.danger : color.brand },
                (loading || confirmDisabled) && styles.loading,
              ]}
            >
              <Text variant="label" color="surface">
                {loading ? '처리하는 중…' : confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[5],
    backgroundColor: 'rgba(25,27,32,0.4)',
  },
  card: {
    width: 400,
    maxWidth: '100%',
    gap: space[2.5],
    padding: space[6],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    boxShadow: '0 16px 40px rgba(25,27,32,0.16)',
  },
  buttons: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  button: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { backgroundColor: color.surfaceMuted },
  loading: { opacity: 0.6 },
});

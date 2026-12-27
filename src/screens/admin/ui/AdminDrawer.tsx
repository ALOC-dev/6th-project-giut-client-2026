import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui';
import { color, space } from '@/theme';

const DRAWER_WIDTH = 560;

// 오른쪽에서 열리는 관리자 패널 (검토 창 등)
export function AdminDrawer({
  visible,
  title,
  onClose,
  footer,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} aria-label="닫기" />
        <View style={styles.panel} role="dialog" aria-label={title}>
          <View style={styles.header}>
            <Text variant="caption" color="textSecondary" style={styles.title}>
              {title}
            </Text>
            <Pressable role="button" aria-label="닫기" onPress={onClose} style={styles.close}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
                <Path
                  d="M6 6l12 12M18 6 6 18"
                  stroke={color.textSecondary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>
            </Pressable>
          </View>
          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(25,27,32,0.4)',
  },
  panel: {
    width: DRAWER_WIDTH,
    maxWidth: '100%',
    height: '100%',
    backgroundColor: color.surface,
    boxShadow: '-8px 0 28px rgba(25,27,32,0.12)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 68,
    paddingHorizontal: space[5],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  title: { fontWeight: '700' },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  bodyContent: { gap: space[4], padding: space[5] },
  footer: {
    padding: space[5],
    paddingTop: space[4],
    gap: space[2],
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
  },
});

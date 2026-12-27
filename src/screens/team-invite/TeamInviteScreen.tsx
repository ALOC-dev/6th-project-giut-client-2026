import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

export type TeamInviteScreenProps = {
  teamName: string;
  roleLabel: string;
  expiryText: string;
  joinable: boolean;
  accepting: boolean;
  errorMessage: string | null;
  onAccept: () => void;
  onLater: () => void;
};

export function TeamInviteScreen({
  teamName,
  roleLabel,
  expiryText,
  joinable,
  accepting,
  errorMessage,
  onAccept,
  onLater,
}: TeamInviteScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space[4] }]}
    >
      <View style={styles.body}>
        <Text variant="caption" color="brandStrong" style={styles.eyebrow}>
          팀 초대
        </Text>
        <Text variant="titleXl" style={styles.center}>
          {teamName}
        </Text>
        <Text variant="body" color="textBody" style={styles.center}>
          팀에서 함께하자고 초대했어요.
        </Text>

        <View style={styles.card}>
          <Row label="합류할 분야" value={roleLabel} strong />
          <View style={styles.divider} />
          <Row label="초대 링크" value={expiryText} />
        </View>

        {!joinable ? (
          <Text variant="caption" color="textMuted" style={styles.center}>
            지금은 이 팀에 합류할 수 없어요. 이미 참여 중이거나 모집이 끝났을 수 있어요.
          </Text>
        ) : null}
      </View>

      <View style={styles.footer}>
        {errorMessage ? (
          <Text variant="caption" color="danger" role="alert" style={styles.center}>
            {errorMessage}
          </Text>
        ) : null}
        <Button label="팀에 합류하기" onPress={onAccept} loading={accepting} disabled={!joinable} />
        <Button label="다음에 할게요" variant="link" onPress={onLater} disabled={accepting} />
      </View>
    </View>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text variant="body" color="textMuted">
        {label}
      </Text>
      <Text variant={strong ? 'bodyStrong' : 'body'} color={strong ? 'brandStrong' : 'ink'}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: space[5],
    backgroundColor: color.surface,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    gap: space[2],
  },
  eyebrow: { textAlign: 'center', fontWeight: '700' },
  center: { textAlign: 'center' },
  card: {
    marginTop: space[6],
    paddingHorizontal: space[4],
    borderRadius: radius.card,
    backgroundColor: color.surfaceSunken,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  divider: { height: 1, backgroundColor: color.lineSoft },
  footer: { gap: space[2] },
});

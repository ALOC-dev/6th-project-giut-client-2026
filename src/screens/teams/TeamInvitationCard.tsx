import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

export type TeamInvitationInfo = {
  roleName: string; // 제안 분야
  message: string | null; // 팀장이 제안과 함께 보낸 메시지
};

// 이 팀이 나에게 보낸 합류 제안. 팀 상세 맨 위에 보여줘요
export function TeamInvitationCard({ roleName, message }: TeamInvitationInfo) {
  const trimmed = message?.trim();

  return (
    <View style={S.card} accessible accessibilityLabel={invitationLabel(roleName, trimmed)}>
      <Text variant="bodyStrong" color="brand">
        합류 제안을 받았어요
      </Text>
      <Text variant="caption" color="brand">
        {`제안 분야 · ${roleName}`}
      </Text>
      {trimmed ? (
        <Text variant="body" color="textBody" style={S.message}>
          {trimmed}
        </Text>
      ) : null}
    </View>
  );
}

function invitationLabel(roleName: string, message?: string) {
  const base = `합류 제안을 받았어요. 제안 분야 ${roleName}`;
  return message ? `${base}. 팀장 메시지: ${message}` : base;
}

const S = StyleSheet.create({
  card: {
    gap: space[1],
    padding: space[4],
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: color.brandTint,
  },
  message: {
    marginTop: space[1],
  },
});

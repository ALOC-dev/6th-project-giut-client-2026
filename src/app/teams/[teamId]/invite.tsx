import * as Linking from 'expo-linking';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { GiutMark } from '@/components/brand/GiutMark';
import { Text } from '@/components/ui';
import { color, space } from '@/theme';
import {
  parseTeamInviteUrl,
  setPendingTeamInvite,
  toTeamInviteHref,
  type TeamInvite,
} from '@/utils/teamInviteLink';

// 초대 링크 주소(/teams/{teamId}/invite#token=...) 그대로 들어왔을 때
// - 앱: 보통은 +native-intent가 초대 화면으로 바로 보내요. 해시가 빠지고 여기로 오면 앱이 받은 원래 링크에서 토큰을 다시 읽어요
// - 웹: 앱이 없는 사람이 브라우저에서 연 경우라 앱에서 열어달라고 안내해요
export default function TeamInviteLinkRoute() {
  const params = useLocalSearchParams<{ teamId?: string; token?: string }>();

  if (Platform.OS === 'web') return <OpenInAppNotice />;

  const invite = findInvite(params.teamId, params.token);
  if (!invite) return <Redirect href="/team-invite" />;

  setPendingTeamInvite(invite);
  return <Redirect href={toTeamInviteHref(invite)} />;
}

function findInvite(teamId?: string, token?: string): TeamInvite | null {
  if (teamId && token) {
    const fromParams = parseTeamInviteUrl(
      `/teams/${teamId}/invite?token=${encodeURIComponent(token)}`,
    );
    if (fromParams) return fromParams;
  }
  const linkingUrl = Linking.getLinkingURL();
  return linkingUrl ? parseTeamInviteUrl(linkingUrl) : null;
}

function OpenInAppNotice() {
  return (
    <View style={styles.screen}>
      <GiutMark width={64} accessible={false} />
      <Text variant="titleLg" style={styles.center}>
        기웃 앱에서 열어주세요
      </Text>
      <Text variant="body" color="textBody" style={styles.center}>
        팀 초대는 기웃 앱에서 받을 수 있어요.{'\n'}앱이 설치된 휴대폰에서 링크를 다시 눌러주세요.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    padding: space[6],
    backgroundColor: color.surface,
  },
  center: { textAlign: 'center' },
});

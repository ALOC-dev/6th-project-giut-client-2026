import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { color, space } from '@/theme';
import { LockedControls } from '@/verification';

import { styles } from './MyTeamScreen.styles';
import { TeamFilterMenu } from './TeamCards';

// 학생 인증 전의 내 팀 헤더. 필터 버튼은 보이기만 해요
export function LockedTeamHeader() {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top,
        paddingHorizontal: space[5],
        backgroundColor: color.surfaceSunken,
      }}
    >
      <View style={styles.header}>
        <Text variant="titleXl" accessibilityRole="header">
          내 팀
        </Text>
        <LockedControls label="팀 필터">
          <TeamFilterMenu value="all" onChange={() => undefined} />
        </LockedControls>
      </View>
    </View>
  );
}

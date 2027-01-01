import { Image, View, type StyleProp, type ViewStyle } from 'react-native';

import { color, space } from '@/theme';

import { BellButton } from './BellButton';
import { Press } from './Press';
import { SearchButton } from './SearchButton';
import { Text } from './Text';

export type AppHeaderProps = {
  onPressLogo?: () => void;
  onPressNotification: () => void;
  onPressSearch: () => void;
  hasUnreadNotification?: boolean;
  notificationLocked?: boolean; // 학생 인증 전
  style?: StyleProp<ViewStyle>;
};

export function AppHeader({
  onPressLogo,
  onPressNotification,
  onPressSearch,
  hasUnreadNotification = false,
  notificationLocked = false,
  style,
}: AppHeaderProps) {
  return (
    <View
      style={[
        {
          height: 56,
          paddingHorizontal: space[4],
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: color.surface,
          borderBottomWidth: 1,
          borderBottomColor: color.lineSoft,
        },
        style,
      ]}
    >
      <Press
        onPress={onPressLogo}
        accessibilityRole={onPressLogo ? 'button' : undefined}
        accessibilityLabel="홈으로 이동"
        scaleOnPress={!!onPressLogo}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space[1.5] }}
      >
        <Text variant="displayNumber" color="brand" maxFontSizeMultiplier={1.5}>
          기웃
        </Text>
        <Image
          source={require('../../../assets/images/giut-symbol.png')}
          accessible={false}
          resizeMode="contain"
          style={{ width: 27, height: 24 }}
        />
      </Press>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[0.5] }}>
        <BellButton
          unread={hasUnreadNotification}
          locked={notificationLocked}
          onPress={onPressNotification}
        />
        <SearchButton onPress={onPressSearch} />
      </View>
    </View>
  );
}

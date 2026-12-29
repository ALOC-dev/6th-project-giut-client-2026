import { StyleSheet, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, space } from '@/theme';

import { NOTIFICATION_TABS, type NotificationTab } from './notification';

type NotificationTabsProps = {
  value: NotificationTab;
  unreadCounts: Record<NotificationTab, number>;
  onChange: (tab: NotificationTab) => void;
};

// 전체 / 팀 / 공모전. 탭 옆 숫자는 안 읽은 알림 수예요 (0이면 숨겨요)
export function NotificationTabs({ value, unreadCounts, onChange }: NotificationTabsProps) {
  return (
    <View style={S.bar} accessibilityRole="tablist">
      {NOTIFICATION_TABS.map(({ key, label }) => {
        const selected = key === value;
        const count = unreadCounts[key];
        return (
          <Press
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={count > 0 ? `${label}, 안 읽은 알림 ${count}개` : label}
            scaleOnPress={false}
            style={S.tab}
          >
            <View style={S.labelRow}>
              <Text variant="titleSm" color={selected ? 'ink' : 'textFaint'}>
                {label}
              </Text>
              {count > 0 && (
                <Text variant="titleSm" color="brand">
                  {count}
                </Text>
              )}
            </View>
            <View style={[S.underline, selected && S.underlineSelected]} />
          </Press>
        );
      })}
    </View>
  );
}

const S = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: space[3],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingBottom: space[3],
  },
  underline: {
    alignSelf: 'stretch',
    marginHorizontal: space[6],
    height: 2,
    marginBottom: -1, // 아래 구분선 위에 겹쳐요
  },
  underlineSelected: {
    backgroundColor: color.ink,
  },
});

import { SymbolView } from 'expo-symbols';
import bold from 'expo-symbols/androidWeights/bold';
import semiBold from 'expo-symbols/androidWeights/semiBold';
import { CirclesThreeIcon } from 'phosphor-react-native';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { GiutMark } from '@/components/brand/GiutMark';
import { BellIcon, BookmarkIcon, EyeIcon, SearchIcon, TeamIcon } from '@/components/icons';
import { MAIN_TAB_ITEMS, type MainTabKey } from '@/components/navigation/mainTabItems';
import type { BottomNavigationItem } from '@/components/ui';
import { ddayLabel, formatDeadline, type Contest } from '@/screens/contests/contest';
import { color, layout, radius, shadow, space, text } from '@/theme';

import { EASE, useReducedMotion } from '../motion';
import { DEMO_SCREEN_WIDTH } from './size';
import { DemoText, scaleStyle, useDemoScale } from './scale';

/** AppHeader와 같은 모양 */
export function DemoHeader({ style }: { style?: StyleProp<ViewStyle> }) {
  const k = useDemoScale();
  const s = (value: StyleProp<ViewStyle>) => scaleStyle(value, k);
  return (
    <View style={s([styles.header, style])}>
      <View style={s(styles.logo)}>
        <DemoText variant="displayNumber" tone="brand">
          기웃
        </DemoText>
        <GiutMark width={27 * k} accessible={false} />
      </View>
      <View style={s(styles.headerButtons)}>
        <View style={s(styles.headerButton)}>
          <BellIcon size={24 * k} strokeWidth={1.8} />
          <View style={s(styles.unreadDot)} />
        </View>
        <View style={s(styles.headerButton)}>
          <SearchIcon size={24 * k} color={color.ink} />
        </View>
      </View>
    </View>
  );
}

/** ContestCard와 같은 모양 */
export function DemoContestCard({ contest }: { contest: Contest }) {
  const k = useDemoScale();
  const s = (value: StyleProp<ViewStyle>) => scaleStyle(value, k);
  const deadlineLabel = contest.deadline ? ddayLabel(contest.deadline) : '';
  return (
    <View style={s(styles.contest)}>
      <View style={s(styles.contestBody)}>
        <DemoText variant="caption">{contest.org}</DemoText>
        <DemoText variant="titleMd" numberOfLines={2}>
          {contest.title}
        </DemoText>
        <View style={s(styles.contestDate)}>
          {deadlineLabel !== '' && (
            <DemoText variant="titleSm" tone="brand">
              {deadlineLabel}
            </DemoText>
          )}
          <DemoText variant="caption">
            {contest.deadline ? formatDeadline(contest.deadline) : '접수 기간 미정'}
          </DemoText>
        </View>
        <View style={s(styles.contestMeta)}>
          <View style={s(styles.contestTeam)}>
            <TeamIcon size={13 * k} />
            <DemoText variant="caption" style={{ fontWeight: text.bodyStrong.fontWeight }}>
              {contest.teamCount}팀
            </DemoText>
          </View>
          <View style={s(styles.contestViews)}>
            <EyeIcon size={14 * k} />
            <DemoText variant="meta" tone="textFaint">
              {contest.views.toLocaleString()}
            </DemoText>
          </View>
        </View>
      </View>
      <View style={s(styles.scrap)}>
        <BookmarkIcon size={20 * k} />
        <DemoText variant="meta" tone="textFaint">
          {contest.scraps.toLocaleString()}
        </DemoText>
      </View>
    </View>
  );
}

const NAV_MARGIN = space[6];
const NAV_CELL = (DEMO_SCREEN_WIDTH - NAV_MARGIN * 2 - space[2] * 2) / MAIN_TAB_ITEMS.length;

/** BottomNavigation과 같은 모양 */
export function DemoNavigation({ tab }: { tab: MainTabKey }) {
  const k = useDemoScale();
  const reduce = useReducedMotion();
  const index = MAIN_TAB_ITEMS.findIndex((item) => item.key === tab);
  const [position] = useState(() => new Animated.Value(index));

  useEffect(() => {
    if (reduce !== false) {
      position.setValue(index);
      return;
    }
    const animation = Animated.timing(position, {
      toValue: index,
      duration: 420,
      easing: EASE.out,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, position, reduce]);

  return (
    <View style={scaleStyle<ViewStyle>(styles.navigation, k)}>
      <Animated.View
        style={[
          scaleStyle<ViewStyle>(styles.selectedTab, k),
          { transform: [{ translateX: Animated.multiply(position, NAV_CELL * k) }] },
        ]}
      />
      {MAIN_TAB_ITEMS.map((item) => (
        <View key={item.key} style={scaleStyle<ViewStyle>(styles.tab, k)}>
          <View style={scaleStyle<ViewStyle>(styles.tabIcon, k)}>
            <DemoTabIcon item={item} selected={item.key === tab} />
          </View>
          <DemoText
            variant="badge"
            tone={item.key === tab ? 'brand' : 'textMuted'}
            style={item.key !== tab && { fontWeight: text.meta.fontWeight }}
          >
            {item.label}
          </DemoText>
        </View>
      ))}
    </View>
  );
}

function DemoTabIcon({ item, selected }: { item: BottomNavigationItem; selected: boolean }) {
  const k = useDemoScale();
  const icon = selected && item.activeIcon ? item.activeIcon : item.icon;
  const tint = selected ? color.brand : color.textMuted;
  if ('phosphor' in icon) return <CirclesThreeIcon size={28 * k} color={tint} weight="bold" />;
  // 탭의 기웃 로고 이미지는 작게 줄이면 거칠어서 같은 모양의 벡터로 그려요
  if ('image' in icon) return <GiutMark width={29 * k} color={tint} accessible={false} />;
  return (
    <SymbolView
      name={icon}
      size={25 * k}
      tintColor={tint}
      weight={{ ios: selected ? 'bold' : 'semibold', android: selected ? bold : semiBold }}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    paddingHorizontal: space[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  logo: { flexDirection: 'row', alignItems: 'center', gap: space[1.5] },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: space[0.5] },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  unreadDot: {
    position: 'absolute',
    top: 8.5,
    right: 8.5,
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: color.brand,
    borderWidth: 1.5,
    borderColor: color.surface,
  },
  contest: {
    flexDirection: 'row',
    gap: space[3],
    paddingVertical: space[4],
    paddingHorizontal: space[5],
  },
  contestBody: { flex: 1, minWidth: 0, gap: space[1.5] },
  contestDate: { flexDirection: 'row', alignItems: 'baseline', gap: space[1.5] },
  contestMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    marginTop: space[0.5],
  },
  contestTeam: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  contestViews: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  scrap: {
    width: 44,
    minHeight: 56,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[0.5],
    marginRight: -space[2],
  },
  navigation: {
    height: layout.bottomNavigationMinHeight,
    marginHorizontal: NAV_MARGIN,
    paddingHorizontal: space[2],
    flexDirection: 'row',
    borderRadius: radius['2xl'],
    backgroundColor: color.surface,
    ...shadow.raised,
  },
  selectedTab: {
    position: 'absolute',
    top: space[1],
    bottom: space[1],
    left: space[2] + space[1],
    width: NAV_CELL - space[2],
    borderRadius: radius.xl,
    backgroundColor: color.surface,
    ...shadow.selection,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabIcon: { height: 28, alignItems: 'center', justifyContent: 'center' },
});

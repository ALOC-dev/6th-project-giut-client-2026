import { Fragment, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AnimatedFilterIcon, ChevronIcon } from '@/components/icons';
import { ACTIVITY_LABEL, ACTIVITY_TABS } from '@/screens/contests/contest';
import { screenStyles as C } from '@/screens/contests/ContestListScreen.styles';

import { getDemoContests } from './demoData';
import { DemoContestCard, DemoHeader } from './DemoParts';
import { DemoText, scaleStyle, useDemoScale } from './scale';
import { DEMO_STATUS_BAR_HEIGHT } from './size';

const SELECTED = 'COMPETITION';

/** 공모전 목록 화면 (ContestListScreen과 같은 모양) */
export function ContestDemo() {
  const k = useDemoScale();
  const s = (value: StyleProp<ViewStyle>) => scaleStyle(value, k);
  const [contests] = useState(getDemoContests);

  return (
    <View style={s(styles.screen)}>
      <DemoHeader style={C.header} />
      <View style={s(C.tabsWrap)}>
        <View style={s([styles.tabs, C.tabs])}>
          {[null, ...ACTIVITY_TABS].map((type) => {
            const on = type === SELECTED;
            return (
              <View key={type ?? 'all'} style={s([styles.tab, C.tab, on && C.tabOn])}>
                <DemoText
                  variant="titleMd"
                  tone={on ? 'ink' : 'textFaint'}
                  style={!on && C.tabOff}
                  numberOfLines={1}
                >
                  {type === null ? '전체' : ACTIVITY_LABEL[type]}
                </DemoText>
              </View>
            );
          })}
        </View>
      </View>
      <View style={s(C.countRow)}>
        <DemoText tone="textSecondary">
          총 <DemoText variant="bodyStrong">{contests.length}</DemoText>건
        </DemoText>
        <View style={s(C.controls)}>
          <View style={s(C.control)}>
            <DemoText variant="bodyStrong">마감 임박 순</DemoText>
            <ChevronIcon size={13 * k} />
          </View>
          <View style={s(C.sep)} />
          <View style={s(C.control)}>
            <DemoText variant="bodyStrong">필터</DemoText>
            <AnimatedFilterIcon size={18 * k} />
          </View>
        </View>
      </View>
      {contests.map((contest, index) => (
        <Fragment key={contest.id}>
          {index > 0 && <View style={s(C.sepLine)} />}
          <DemoContestCard contest={contest} />
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: DEMO_STATUS_BAR_HEIGHT },
  tabs: { flexDirection: 'row' },
  // 화면 밖으로 넘치는 탭이 찌그러지지 않게 해요
  tab: { flexShrink: 0 },
});

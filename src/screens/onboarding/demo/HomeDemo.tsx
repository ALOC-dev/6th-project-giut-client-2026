import { Fragment, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { GiutMark } from '@/components/brand/GiutMark';
import { CATEGORY_LABEL } from '@/screens/contests/contest';
import { HOME_CATEGORIES } from '@/screens/home/categories';
import { S as deadlineStyles } from '@/screens/home/DeadlineSection.styles';
import { color, role, space } from '@/theme';
import { formatDday, formatShortDate } from '@/utils/date';

import { getDemoContests, getDemoDeadline } from './demoData';
import { DemoContestCard, DemoHeader } from './DemoParts';
import { DemoText, scaleStyle, useDemoScale } from './scale';
import { DEMO_STATUS_BAR_HEIGHT } from './size';

function SectionHeader({ title, more }: { title: string; more: string }) {
  const k = useDemoScale();
  return (
    <View style={scaleStyle<ViewStyle>(deadlineStyles.header, k)}>
      <DemoText variant="titleLg">{title}</DemoText>
      <DemoText variant="caption" tone="textMuted">
        {more}
      </DemoText>
    </View>
  );
}

/** 홈 화면 (HomeScreen과 같은 모양) */
export function HomeDemo() {
  const k = useDemoScale();
  const s = (value: StyleProp<ViewStyle>) => scaleStyle(value, k);
  const D = deadlineStyles;
  const [deadline] = useState(getDemoDeadline);
  const [contests] = useState(getDemoContests);

  return (
    <View style={s(styles.home)}>
      <DemoHeader />

      <View style={s(D.section)}>
        <SectionHeader title="일주일 내 마감" more="더보기 ›" />
        <View style={s(D.list)}>
          <View style={s([D.card, { backgroundColor: role.dev.tint }])}>
            <GiutMark
              width={200 * k}
              color={role.dev.base}
              style={s(D.fallbackSymbol)}
              accessible={false}
            />
            <View style={s(D.content)}>
              <View style={s(D.topRow)}>
                <View style={s([D.badge, D.badgeFallback])}>
                  <DemoText variant="badge" style={{ color: role.dev.text }}>
                    {CATEGORY_LABEL[deadline.category]}
                  </DemoText>
                </View>
                <DemoText variant="meta" tone="textMuted">
                  1 / 5
                </DemoText>
              </View>
              <View style={s(D.ddayRow)}>
                {formatDday(deadline.deadline)
                  .split('')
                  .map((char, index) => (
                    <View
                      key={index}
                      style={s([D.ddayBox, D.ddayBoxFallback, char === '-' && D.ddayDash])}
                    >
                      <View style={s(D.ddayLineWrap)}>
                        <View style={s([D.ddayLine, D.ddayLineFallback])} />
                      </View>
                      <DemoText
                        variant="displayNumber"
                        style={[D.ddayText, { color: role.dev.text }]}
                      >
                        {char}
                      </DemoText>
                    </View>
                  ))}
              </View>
              <View style={s(D.bottom)}>
                <DemoText variant="caption" tone="textMuted">
                  {formatShortDate(deadline.deadline)} 마감
                </DemoText>
                <DemoText variant="titleMd" numberOfLines={1}>
                  {deadline.title}
                </DemoText>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={s(D.section)}>
        <SectionHeader title="분야별로 둘러보기" more="전체 보기 ›" />
        <View style={s(styles.categories)}>
          {HOME_CATEGORIES.map(({ label, Icon }) => (
            <View key={label} style={s(styles.category)}>
              <Icon size={24 * k} color={color.ink} />
              <DemoText variant="caption">{label}</DemoText>
            </View>
          ))}
        </View>
      </View>

      <View style={s(styles.recommendation)}>
        <SectionHeader title="기웃 사용자님을 위한 추천" more="더보기 ›" />
        {contests.slice(1, 3).map((contest, index) => (
          <Fragment key={contest.id}>
            {index > 0 && <View style={s(styles.separator)} />}
            <DemoContestCard contest={contest} />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  home: { paddingTop: DEMO_STATUS_BAR_HEIGHT },
  categories: {
    paddingTop: space[4],
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: space[4],
    rowGap: space[5],
  },
  category: { width: '20%', alignItems: 'center', paddingBottom: space[2.5], gap: space[2] },
  recommendation: { marginTop: space[4], paddingTop: space[6], gap: space[1] },
  separator: { height: 1, backgroundColor: color.lineSoft, marginHorizontal: space[5] },
});

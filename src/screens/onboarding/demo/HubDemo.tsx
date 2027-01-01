import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { GiutMark } from '@/components/brand/GiutMark';
import { AnimatedFilterIcon, SearchIcon } from '@/components/icons';
import { styles as H } from '@/screens/giuthub/HubScreen.styles';
import { NO_ROLE_COLOR, ROLE_COLOR, type Person } from '@/screens/giuthub/types';
import { color, radius, shadow, space } from '@/theme';

import { DEMO_PEOPLE } from './demoData';
import { DemoText, scaleStyle, useDemoScale } from './scale';
import { DEMO_STATUS_BAR_HEIGHT } from './size';

function PersonDemoCard({ person }: { person: Person }) {
  const k = useDemoScale();
  const s = (value: StyleProp<ViewStyle>) => scaleStyle(value, k);
  const tone = person.role ? ROLE_COLOR[person.role] : NO_ROLE_COLOR;
  return (
    <View style={s(styles.card)}>
      <View style={s([styles.avatar, { backgroundColor: tone.tint }])}>
        <Svg width={52 * k} height={52 * k} viewBox="0 0 48 48" fill="none">
          <Circle cx={24} cy={16} r={9} stroke={tone.main} strokeWidth={3} />
          <Path
            d="M8 42c0-8.8 7.2-15 16-15s16 6.2 16 15"
            stroke={tone.main}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </Svg>
      </View>
      <View style={s(styles.nameRow)}>
        <DemoText variant="titleSm" numberOfLines={1} style={styles.name}>
          {person.name}
        </DemoText>
        <DemoText variant="caption" tone="textMuted" numberOfLines={1} style={styles.department}>
          {person.dept}
        </DemoText>
      </View>
      <DemoText variant="caption" numberOfLines={2} style={styles.bio}>
        {person.bio}
      </DemoText>
      <DemoText variant="caption" numberOfLines={1} style={[styles.tags, { color: tone.text }]}>
        {person.tags.map((tag) => `#${tag}`).join(' ')}
      </DemoText>
    </View>
  );
}

/** 기웃허브 화면 (HubScreen과 같은 모양) */
export function HubDemo() {
  const k = useDemoScale();
  const s = (value: StyleProp<ViewStyle>) => scaleStyle(value, k);

  return (
    <View>
      <View style={s([H.header, styles.header])}>
        <View style={s(H.titleRow)}>
          <DemoText variant="displayNumber" tone="brand">
            기웃허브
          </DemoText>
          <GiutMark width={30 * k} accessible={false} />
        </View>
        <View style={s(H.controls)}>
          <View style={s([H.search, H.searchFallback, shadow.card])}>
            <View style={s(H.searchContent)}>
              <SearchIcon size={18 * k} />
              <DemoText variant="label" tone="textFaint" numberOfLines={1}>
                이름, 학과, 기술 스택으로 찾기
              </DemoText>
            </View>
          </View>
          <View style={s([styles.filter, H.searchFallback, shadow.card])}>
            <AnimatedFilterIcon size={18 * k} />
            <DemoText variant="label">필터</DemoText>
          </View>
        </View>
      </View>
      <View style={s([H.content, styles.people])}>
        {DEMO_PEOPLE.map((person) => (
          <PersonDemoCard key={person.id} person={person} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 실제 화면은 목록 위에 떠 있지만, 여기서는 스크롤이 없어서 위에서부터 차례로 쌓아요
  header: { position: 'relative', paddingTop: DEMO_STATUS_BAR_HEIGHT },
  filter: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[3],
    borderRadius: radius.full,
  },
  people: {
    paddingTop: space[3],
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: space[6],
  },
  card: { width: '48%', minWidth: 0 },
  avatar: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space[1],
    marginTop: space[3],
    paddingBottom: space[2],
    borderBottomWidth: 1.5,
    borderBottomColor: color.textFaint,
  },
  name: { flexShrink: 1, minWidth: 0 },
  department: { flexShrink: 2, minWidth: 0 },
  bio: { minHeight: 36, marginTop: space[2] },
  tags: { marginTop: space[1] },
});

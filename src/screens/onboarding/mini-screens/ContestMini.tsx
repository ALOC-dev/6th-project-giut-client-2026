import React from 'react';
import { Text, View } from 'react-native';

import {
  Bell,
  Bookmark,
  ChevronDown,
  Eye,
  FilterIcon,
  IconScale,
  LogoMark,
  Plus,
  Search,
  Team13,
} from '@/components/icons';
import { color as C } from '@/theme';
import { FloatNav, K, MINI_H, MINI_W, s, t } from './MiniScreenLayout';

const ITEMS = [
  {
    org: 'OO문화재단',
    title: '2026 청년 문화기획 아이디어 공모전',
    dd: '오늘 마감',
    date: '11.08 (일)',
    teams: 3,
    views: '1,820',
    saves: '212',
  },
  {
    org: 'OO커머스',
    title: '마케팅 챌린지 위크 시즌 3',
    dd: '',
    date: '11.13 (금) 마감',
    teams: 4,
    views: '2,310',
    saves: '305',
  },
  {
    org: 'OO연구원',
    title: '미래 사회 정책 논문 공모',
    dd: '',
    date: '11.20 (금) 마감',
    teams: 0,
    views: '480',
    saves: '37',
  },
  {
    org: 'OO필름',
    title: '숏폼 영상 콘텐츠 공모전',
    dd: '',
    date: '11.24 (화) 마감',
    teams: 2,
    views: '1,270',
    saves: '154',
  },
  {
    org: 'OO디자인',
    title: '친환경 패키지 디자인 공모전',
    dd: '',
    date: '12.10 (목) 마감',
    teams: 2,
    views: '1,540',
    saves: '233',
  },
];
const TABS = ['전체', '공모전', '경진대회', '해커톤', '서포터즈', '봉사활동', '창업'];

export function ContestMini({ homePressed }: { homePressed: boolean }) {
  return (
    <IconScale.Provider value={K}>
      <View
        style={s({ width: MINI_W, height: MINI_H, backgroundColor: C.surface, overflow: 'hidden' })}
      >
        <View style={s({ height: 40 })} />
        <View
          style={s({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 18,
            paddingHorizontal: 20,
            paddingBottom: 10,
          })}
        >
          <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 6 })}>
            <Text style={s(t(24, '800', C.brand, { letterSpacing: -0.5 }))}>기웃</Text>
            <LogoMark />
          </View>
          <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 16 })}>
            <Bell size={24} color={C.ink} />
            <Search size={24} color={C.ink} />
          </View>
        </View>
        <View
          style={s({
            flexDirection: 'row',
            gap: 22,
            paddingHorizontal: 20,
            borderBottomWidth: 1,
            borderBottomColor: C.lineSoft,
            overflow: 'hidden',
          })}
        >
          {TABS.map((tb) => {
            const on = tb === '공모전';
            return (
              <View
                key={tb}
                style={s({
                  paddingTop: 10,
                  paddingBottom: 11,
                  borderBottomWidth: 2,
                  borderBottomColor: on ? C.ink : 'transparent',
                  marginBottom: -1,
                })}
              >
                <Text style={s(t(16, on ? '700' : '500', on ? C.ink : C.textFaint))}>{tb}</Text>
              </View>
            );
          })}
        </View>
        <View
          style={s({
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 14,
            paddingHorizontal: 20,
            paddingBottom: 4,
          })}
        >
          <Text style={s(t(14, '400', C.textSecondary))}>
            총 <Text style={s(t(14, '700', C.ink))}>5</Text>건
          </Text>
          <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 12 })}>
            <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 4 })}>
              <Text style={s(t(13, '600', C.ink))}>마감 임박 순</Text>
              <ChevronDown />
            </View>
            <View style={s({ width: 1, height: 12, backgroundColor: C.line })} />
            <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 5 })}>
              <Text style={s(t(13, '600', C.ink))}>필터</Text>
              <FilterIcon />
            </View>
          </View>
        </View>
        <View style={s({ gap: 4, paddingTop: 4 })}>
          {ITEMS.map((it) => (
            <View
              key={it.title}
              style={s({
                paddingVertical: 16,
                paddingHorizontal: 20,
                flexDirection: 'row',
                gap: 12,
              })}
            >
              <View style={s({ flex: 1, minWidth: 0, gap: 6 })}>
                <Text style={s(t(13, '400', C.ink))}>{it.org}</Text>
                <Text style={s(t(17, '500', C.ink, { letterSpacing: -0.3, lineHeight: 24 }))}>
                  {it.title}
                </Text>
                <View style={s({ flexDirection: 'row', alignItems: 'baseline', gap: 6 })}>
                  {!!it.dd && <Text style={s(t(16, '800', C.brand))}>{it.dd}</Text>}
                  <Text style={s(t(13, '400', C.ink))}>{it.date}</Text>
                </View>
                <View
                  style={s({ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 })}
                >
                  <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 5 })}>
                    <Team13 />
                    <Text style={s(t(13, '700', it.teams ? C.ink : C.textFaint))}>
                      {it.teams}팀
                    </Text>
                  </View>
                  <View
                    style={s({ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 6 })}
                  >
                    <Eye size={14} color={C.textFaint} stroke={1.8} />
                    <Text style={s(t(12, '400', C.textFaint))}>{it.views}</Text>
                  </View>
                </View>
              </View>
              <View
                style={s({
                  alignSelf: 'center',
                  width: 44,
                  marginRight: -8,
                  alignItems: 'center',
                  gap: 2,
                })}
              >
                <Bookmark color={C.textMuted} stroke={1.8} />
                <Text style={s(t(12, '600', C.textMuted))}>{it.saves}</Text>
              </View>
            </View>
          ))}
        </View>
        <View
          style={s({
            position: 'absolute',
            right: 20,
            bottom: 98,
            zIndex: 25,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            height: 52,
            paddingLeft: 16,
            paddingRight: 20,
            borderRadius: 999,
            backgroundColor: C.brand,
            shadowColor: C.brand,
            shadowOpacity: 0.35,
            shadowRadius: 9,
            shadowOffset: { width: 0, height: 6 },
            elevation: 6,
          })}
        >
          <Plus />
          <Text style={s(t(15, '700', C.surface))}>공모전 등록</Text>
        </View>
        <FloatNav active="home" pillTo={0} lit="home" pressed={homePressed ? 'home' : null} />
      </View>
    </IconScale.Provider>
  );
}

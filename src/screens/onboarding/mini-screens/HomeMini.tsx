import React from 'react';
import { Animated, Text, View } from 'react-native';

import {
  BannerMark,
  Bell,
  Bookmark,
  CATS,
  CatIcon,
  Eye,
  IconScale,
  LogoMark,
  Search,
  TeamFill,
} from '@/components/icons';
import { color as C } from '@/theme';
import { EASE, useTween } from '../motion';
import { FloatNav, K, MINI_H, MINI_W, s, t, type TabKey } from './MiniScreenLayout';

const h2Row = (title: string, more: string, pad: { pt: number; pb: number }) => (
  <View
    style={s({
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: pad.pt,
      paddingBottom: pad.pb,
    })}
  >
    <Text style={s(t(20, '700', C.ink, { letterSpacing: -0.5 }))}>{title}</Text>
    <Text style={s(t(13, '500', C.textMuted))}>{more}</Text>
  </View>
);

const REC = [
  {
    org: '한국광고홍보학회',
    title: 'Z세대 브랜드 캠페인 기획 공모전',
    dd: 'D-Day',
    date: '11.12 (목)',
    teams: 3,
    views: '1,820',
    saves: '212',
  },
  {
    org: '청년디지털재단',
    title: '생성형 AI 서비스 아이디어 챌린지',
    dd: 'D-6',
    date: '11.18 (수)',
    teams: 12,
    views: '4,305',
    saves: '538',
  },
  {
    org: '서울디자인센터',
    title: '공공 사이니지 UX 개선 공모전',
    dd: 'D-11',
    date: '11.23 (월)',
    teams: 5,
    views: '960',
    saves: '87',
  },
];

export function HomeMini({
  catLit,
  catPress,
  nav,
}: {
  catLit: boolean;
  catPress: boolean;
  nav: { pillTo: 0 | 2; lit: TabKey; pressed: TabKey | null };
}) {
  const lit = useTween(catLit ? 1 : 0, 220, EASE.ease, false);
  const press = useTween(catPress ? 1 : 0, 280, EASE.out);
  return (
    <IconScale.Provider value={K}>
      <View
        style={s({ width: MINI_W, height: MINI_H, backgroundColor: C.surface, overflow: 'hidden' })}
      >
        <View style={s({ height: 30 })} />
        <View
          style={s({
            height: 52,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: 20,
            paddingRight: 8,
          })}
        >
          <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 4 })}>
            <Text style={s(t(25, '800', C.brand, { letterSpacing: -1 }))}>기웃</Text>
            <LogoMark />
          </View>
          <View style={s({ flexDirection: 'row' })}>
            <View
              style={s({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' })}
            >
              <Bell />
              <View
                style={s({
                  position: 'absolute',
                  top: 10,
                  right: 11,
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: C.brand,
                  borderWidth: 1.5,
                  borderColor: C.surface,
                })}
              />
            </View>
            <View
              style={s({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' })}
            >
              <Search />
            </View>
          </View>
        </View>

        {h2Row('일주일 내 마감', '더보기 ›', { pt: 4, pb: 10 })}
        <View
          style={s({
            marginHorizontal: 16,
            borderRadius: 24,
            backgroundColor: C.onboardingDemoBanner,
            shadowColor: C.ink,
            shadowOpacity: 0.06,
            shadowRadius: 13,
            shadowOffset: { width: 0, height: 10 },
            elevation: 3,
          })}
        >
          <View
            style={s({
              height: 200,
              borderRadius: 24,
              overflow: 'hidden',
              backgroundColor: C.onboardingDemoBanner,
              paddingTop: 20,
              paddingHorizontal: 22,
              paddingBottom: 24,
              justifyContent: 'space-between',
            })}
          >
            <View
              style={s({
                position: 'absolute',
                right: -22,
                bottom: -30,
                opacity: 0.2,
                transform: [{ rotate: '-8deg' }],
              })}
            >
              <BannerMark />
            </View>
            <View
              style={s({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              })}
            >
              <View
                style={s({
                  paddingVertical: 4,
                  paddingHorizontal: 10,
                  borderRadius: 999,
                  backgroundColor: C.surfaceGlassFallback,
                })}
              >
                <Text style={s(t(12, '600', C.roleMktText))}>마케팅</Text>
              </View>
              <Text style={s(t(12, '600', C.textMuted))}>1 / 6</Text>
            </View>
            <View style={s({ flexDirection: 'row', gap: 4 })}>
              {'D-DAY'.split('').map((c, i) => (
                <View
                  key={i}
                  style={s({
                    width: c === '-' ? 26 : 46,
                    height: 62,
                    borderRadius: 10,
                    backgroundColor: C.surfaceGlassFallback,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  })}
                >
                  <View
                    style={s({
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 30.5,
                      height: 1,
                      backgroundColor: C.line,
                    })}
                  />
                  <Text style={s(t(42, '800', C.roleMktText, { letterSpacing: -0.8 }))}>{c}</Text>
                </View>
              ))}
            </View>
            <View style={s({ gap: 4 })}>
              <Text style={s(t(12, '400', C.textMuted))}>11.12 (목) 마감</Text>
              <Text numberOfLines={1} style={s(t(18, '700', C.ink, { letterSpacing: -0.4 }))}>
                대학생 마케팅 아이디어 경진대회
              </Text>
            </View>
          </View>
        </View>

        {h2Row('분야별로 둘러보기', '전체 보기 ›', { pt: 20, pb: 12 })}
        <View
          style={s({ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, paddingHorizontal: 10 })}
        >
          {CATS.map((c, i) => (
            <View key={c.label} style={s({ width: '20%', alignItems: 'center', gap: 6 })}>
              {i === 0 ? (
                <Animated.View
                  style={s({
                    width: 44,
                    height: 40,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: lit.interpolate({
                      inputRange: [0, 1],
                      outputRange: [C.surface, C.brandTint],
                    }),
                  })}
                >
                  <Animated.View
                    style={s({
                      transform: [
                        {
                          scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }),
                        },
                      ],
                    })}
                  >
                    <CatIcon d={c.d} />
                  </Animated.View>
                </Animated.View>
              ) : (
                <View
                  style={s({
                    width: 44,
                    height: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  <CatIcon d={c.d} />
                </View>
              )}
              <Text numberOfLines={1} style={s(t(12, '600', C.ink, { letterSpacing: -0.3 }))}>
                {c.label}
              </Text>
            </View>
          ))}
        </View>

        {h2Row('기웃 사용자님을 위한 추천', '더보기 ›', { pt: 22, pb: 12 })}
        <View style={s({ paddingHorizontal: 20 })}>
          {REC.map((r, i) => (
            <View
              key={r.title}
              style={s({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingTop: i ? 16 : 8,
                paddingBottom: 16,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: C.lineSoft,
              })}
            >
              <View style={s({ flex: 1, minWidth: 0, gap: 4 })}>
                <Text style={s(t(12, '500', C.ink))}>{r.org}</Text>
                <Text
                  numberOfLines={1}
                  style={s(t(16, '700', C.ink, { letterSpacing: -0.3, lineHeight: 21.6 }))}
                >
                  {r.title}
                </Text>
                <Text style={s(t(13, '400', C.textMuted))}>
                  <Text style={s(t(15, '800', C.brand))}>{r.dd} </Text>
                  {r.date} 마감
                </Text>
                <View
                  style={s({ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 2 })}
                >
                  <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 4 })}>
                    <TeamFill />
                    <Text style={s(t(12, '600', C.textBody))}>{r.teams}팀</Text>
                  </View>
                  <View style={s({ flexDirection: 'row', alignItems: 'center', gap: 4 })}>
                    <Eye />
                    <Text style={s(t(12, '400', C.textFaint))}>{r.views}</Text>
                  </View>
                </View>
              </View>
              <View style={s({ width: 44, alignItems: 'center', gap: 2 })}>
                <Bookmark />
                <Text style={s(t(11, '400', C.textMuted))}>{r.saves}</Text>
              </View>
            </View>
          ))}
        </View>

        <FloatNav active="home" {...nav} />
      </View>
    </IconScale.Provider>
  );
}

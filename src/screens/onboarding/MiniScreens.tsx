/**
 * 데모 휴대폰 속 화면 3개 — 실제 화면 값을 2/3 크기로 직접 렌더링한다.
 * 홈 / 공모전 목록 / 기웃허브 + 떠 있는 하단 탭 (캔버스 그대로)
 */
import React from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { color as C } from '@/theme';
import { EASE, useTween } from './motion';
import {
  BannerMark,
  Bell,
  Bookmark,
  CATS,
  CatIcon,
  ChevronDown,
  Eye,
  FilterIcon,
  FilterSmall,
  HubMark,
  IconScale,
  LogoMark,
  NavChat,
  NavHome,
  NavHub,
  NavMy,
  NavTeam,
  PersonLine,
  Plus,
  Search,
  Team13,
  TeamFill,
} from '@/components/icons/OnboardingIcons';

export const MINI_W = 390;
export const MINI_H = 810;

const t = (
  size: number,
  weight: '400' | '500' | '600' | '700' | '800',
  textColor: string = C.ink,
  extra?: object,
) => ({ fontSize: size, fontWeight: weight, color: textColor, ...extra });

/**
 * 휴대폰 속 화면은 실제 앱 크기(390 × 810) 값으로 적어 두고, 그릴 때 K(2/3)를 곱한 크기로 직접 그린다.
 * transform: scale로 통째로 줄이면 기기에 따라 글자·아이콘이 뭉개져 보여서 이렇게 한다.
 */
export const K = 2 / 3;
const SCALE_KEYS = new Set([
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'top',
  'left',
  'right',
  'bottom',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'padding',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingHorizontal',
  'paddingVertical',
  'gap',
  'rowGap',
  'columnGap',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderWidth',
  'borderTopWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderRightWidth',
  'fontSize',
  'lineHeight',
  'letterSpacing',
  'shadowRadius',
  'translateX',
  'translateY',
]);
function s(style: any): any {
  if (Array.isArray(style)) return style.map(s);
  if (
    !style ||
    typeof style !== 'object' ||
    style instanceof Animated.Value ||
    typeof style.interpolate === 'function'
  )
    return style;
  const out: any = {};
  for (const key of Object.keys(style)) {
    const v = style[key];
    if (key === 'transform' && Array.isArray(v)) out[key] = v.map(s);
    else if (key === 'shadowOffset' && v)
      out[key] = { width: (v.width ?? 0) * K, height: (v.height ?? 0) * K };
    else if (SCALE_KEYS.has(key) && typeof v === 'number') out[key] = v * K;
    else out[key] = v;
  }
  return out;
}

/* ───────── 떠 있는 하단 탭 */

type TabKey = 'home' | 'hub';
const PILL_EASE = Easing.bezier(0.2, 1.1, 0.3, 1);

/**
 * active: 이 화면의 탭. pillTo: 흰 알약이 있을 칸(0 홈, 2 기웃허브) — 바뀌면 .42s로 미끄러짐.
 * lit: 강조색(파랑)인 탭. pressed: 눌린 탭 — 아이콘이 3px 올라가며 94% (.28s 튀는 곡선)
 */
export function FloatNav({
  active,
  pillTo,
  lit,
  pressed,
}: {
  active: TabKey;
  pillTo: 0 | 2;
  lit: TabKey;
  pressed?: TabKey | null;
}) {
  const pill = useTween(pillTo, 420, PILL_EASE);
  const tabs: { key: string; label: string }[] = [
    { key: 'home', label: '홈' },
    { key: 'team', label: '팀' },
    { key: 'hub', label: '기웃허브' },
    { key: 'chat', label: '채팅' },
    { key: 'my', label: '마이' },
  ];
  return (
    <>
      {/* 탭 뒤는 흰색으로 덮는다 */}
      <View
        style={s({
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 100,
          backgroundColor: C.surface,
          zIndex: 19,
        })}
      />
      <View
        style={s({
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 20,
          zIndex: 20,
          height: 64,
          borderRadius: 20,
          backgroundColor: C.surface,
          borderWidth: 1,
          borderColor: C.lineSoft,
          shadowColor: C.ink,
          shadowOpacity: 0.07,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 10 },
          elevation: 4,
        })}
      >
        <View style={s({ flex: 1, flexDirection: 'row', paddingHorizontal: 8 })}>
          <Animated.View
            style={s({
              position: 'absolute',
              top: 4,
              bottom: 4,
              left: 12,
              width: 62,
              borderRadius: 16,
              backgroundColor: C.surface,
              shadowColor: C.ink,
              shadowOpacity: 0.22,
              shadowRadius: 4.5,
              shadowOffset: { width: 0, height: 3 },
              elevation: 3,
              transform: [
                { translateX: pill.interpolate({ inputRange: [0, 2], outputRange: [0, 140 * K] }) },
              ],
            })}
          />
          {tabs.map((tb) => (
            <NavTab
              key={tb.key}
              k={tb.key}
              label={tb.label}
              lit={lit === tb.key}
              bold={active === tb.key || lit === tb.key}
              pressed={pressed === tb.key}
            />
          ))}
        </View>
      </View>
      <View
        style={s({
          position: 'absolute',
          left: (MINI_W - 134) / 2,
          bottom: 8,
          zIndex: 21,
          width: 134,
          height: 5,
          borderRadius: 3,
          backgroundColor: C.ink,
        })}
      />
    </>
  );
}

function NavTab({
  k,
  label,
  lit,
  pressed,
}: {
  k: string;
  label: string;
  lit: boolean;
  bold?: boolean;
  pressed: boolean;
}) {
  const press = useTween(pressed ? 1 : 0, 280, EASE.pop);
  // 색 .2s — 회색 아이콘 위에 파란 아이콘을 겹쳐 투명도로 바꾼다
  const on = useTween(lit ? 1 : 0, 200, EASE.out);
  const onText = useTween(lit ? 1 : 0, 200, EASE.out, false);
  const icon = (color: string) =>
    k === 'home' ? (
      <NavHome color={color} on={lit} />
    ) : k === 'team' ? (
      <NavTeam color={color} />
    ) : k === 'hub' ? (
      <NavHub color={color} />
    ) : k === 'chat' ? (
      <NavChat color={color} />
    ) : (
      <NavMy color={color} />
    );
  return (
    <View style={s({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 })}>
      <Animated.View
        style={s({
          height: 28,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [
            { translateY: press.interpolate({ inputRange: [0, 1], outputRange: [0, -3 * K] }) },
            { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) },
          ],
        })}
      >
        <Animated.View
          style={s({ opacity: on.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) })}
        >
          {icon(C.textMuted)}
        </Animated.View>
        <Animated.View style={s({ position: 'absolute', opacity: on })}>
          {icon(C.brand)}
        </Animated.View>
      </Animated.View>
      <Animated.Text
        style={s([
          t(11, lit ? '800' : '700', C.textMuted, { lineHeight: 14 }),
          {
            color: onText.interpolate({ inputRange: [0, 1], outputRange: [C.textMuted, C.brand] }),
          },
        ])}
      >
        {label}
      </Animated.Text>
    </View>
  );
}

/* ───────── 홈 */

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

/** catLit: '공모전' 칸 강조, catPress: 누르는 순간 94% */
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

        {h2Row('이번 주 마감', '더보기 ›', { pt: 4, pb: 10 })}
        {/* 배너 */}
        <View
          style={s({
            marginHorizontal: 16,
            borderRadius: 24,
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

/* ───────── 공모전 목록 */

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

/** 홈에서 '공모전' 분야를 눌러 들어온 목록. homePressed: 홈 탭 누르는 순간 */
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

/* ───────── 기웃허브 */

const PEOPLE = [
  {
    name: '기웃 사용자',
    dept: '인공지능학과',
    bio: 'Aspiring ML Engineer | 한양대 인공지능학과 | 데이터로 문제를 풀어요',
    tags: '#Python #데이터분석 #ML',
    bg: C.roleDevTint,
    fg: C.roleDev,
    tag: C.roleDevText,
  },
  {
    name: '이루매1',
    dept: '시각디자인과',
    bio: '🎨 Product Designer | 🎓 홍익대 시각디자인과 | ✨ UI/UX 디자인과 브랜딩에 관심 있어요',
    tags: '#UI디자인 #Figma #공모전',
    bg: C.roleDesignTint,
    fg: C.roleDesign,
    tag: C.roleDesignText,
  },
  {
    name: '이루매2',
    dept: '경영학과',
    bio: 'Aspiring PM | 연세대 경영학과 | 스타트업 창업 동아리 회장',
    tags: '#서비스기획 #창업 #PM',
    bg: C.rolePlanTint,
    fg: C.rolePlan,
    tag: C.rolePlanText,
  },
  {
    name: '이루매3',
    dept: '컴퓨터공학과',
    bio: 'Frontend Developer @ 고려대 컴퓨터공학과 | React · TypeScript',
    tags: '#React #TypeScript #해커톤',
    bg: C.roleDevTint,
    fg: C.roleDev,
    tag: C.roleDevText,
  },
];

export function HubMini({ nav }: { nav: { pillTo: 0 | 2; lit: TabKey; pressed: TabKey | null } }) {
  return (
    <IconScale.Provider value={K}>
      <View
        style={s({ width: MINI_W, height: MINI_H, backgroundColor: C.surface, overflow: 'hidden' })}
      >
        <View
          style={s({
            paddingTop: 180,
            paddingHorizontal: 14,
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: 12,
            rowGap: 22,
          })}
        >
          {PEOPLE.map((p) => (
            <View key={p.name} style={s({ width: (MINI_W - 28 - 12) / 2 })}>
              <View
                style={s({
                  aspectRatio: 1,
                  borderRadius: 12,
                  backgroundColor: p.bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
              >
                <PersonLine color={p.fg} />
              </View>
              <View
                style={s({
                  flexDirection: 'row',
                  alignItems: 'baseline',
                  gap: 5,
                  marginTop: 12,
                  paddingBottom: 7,
                  borderBottomWidth: 1.5,
                  borderBottomColor: C.textFaint,
                })}
              >
                <Text
                  numberOfLines={1}
                  style={s([t(15, '700', C.ink, { letterSpacing: -0.3 }), { flexShrink: 1 }])}
                >
                  {p.name}
                </Text>
                <Text numberOfLines={1} style={s([t(12, '600', C.textMuted), { flexShrink: 2 }])}>
                  {p.dept}
                </Text>
              </View>
              <Text
                numberOfLines={2}
                style={s([t(12, '400', C.ink, { lineHeight: 18 }), { marginTop: 7 }])}
              >
                {p.bio}
              </Text>
              <Text numberOfLines={1} style={s([t(12, '600', p.tag), { marginTop: 4 }])}>
                {p.tags}
              </Text>
            </View>
          ))}
        </View>
        {/* 위 고정 헤더 */}
        <View
          style={s({
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            zIndex: 10,
            paddingTop: 40,
            backgroundColor: C.surface,
            borderBottomWidth: 1,
            borderBottomColor: C.lineSoft,
            shadowColor: C.ink,
            shadowOpacity: 0.05,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 10 },
            elevation: 2,
          })}
        >
          <View
            style={s({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingTop: 16,
              paddingHorizontal: 20,
              paddingBottom: 4,
            })}
          >
            <Text style={s(t(24, '800', C.brand, { letterSpacing: -0.6 }))}>기웃허브</Text>
            <View style={s({ marginTop: 4 })}>
              <HubMark width={27} height={20} color={C.brand} />
            </View>
          </View>
          <View
            style={s({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingVertical: 14,
              paddingHorizontal: 20,
            })}
          >
            <View
              style={s({
                flex: 1,
                minWidth: 0,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                height: 44,
                paddingHorizontal: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: C.lineSoft,
              })}
            >
              <Search size={18} color={C.textFaint} />
              <Text numberOfLines={1} style={s(t(15, '400', C.textFaint))}>
                이름, 학과, 관심사로 찾기
              </Text>
            </View>
            <View
              style={s({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                height: 44,
                paddingHorizontal: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: C.lineSoft,
              })}
            >
              <FilterSmall />
              <Text style={s(t(14, '600', C.ink))}>필터</Text>
            </View>
          </View>
        </View>
        <FloatNav active="hub" {...nav} />
      </View>
    </IconScale.Provider>
  );
}

import React from 'react';
import { Text, View } from 'react-native';

import { FilterSmall, HubMark, IconScale, PersonLine, Search } from '@/components/icons';
import { color as C } from '@/theme';
import { FloatNav, K, MINI_H, MINI_W, s, t, type TabKey } from './MiniScreenLayout';

const PEOPLE = [
  {
    name: '기웃 사용자',
    dept: '인공지능학과',
    bio: 'Aspiring ML Engineer | 인공지능학과 | 데이터로 문제를 풀어요',
    tags: '#Python #데이터분석 #ML',
    bg: C.roleDevTint,
    fg: C.roleDev,
    tag: C.roleDevText,
  },
  {
    name: '이루매1',
    dept: '디자인학과',
    bio: '🎨 Product Designer | ✨ 디자인학과 | UI/UX 디자인과 브랜딩에 관심 있어요',
    tags: '#UI디자인 #Figma #공모전',
    bg: C.roleDesignTint,
    fg: C.roleDesign,
    tag: C.roleDesignText,
  },
  {
    name: '이루매2',
    dept: '경영학부',
    bio: 'Aspiring PM | 경영학부 | 스타트업 창업 동아리 회장',
    tags: '#서비스기획 #창업 #PM',
    bg: C.rolePlanTint,
    fg: C.rolePlan,
    tag: C.rolePlanText,
  },
  {
    name: '이루매3',
    dept: '컴퓨터과학부',
    bio: 'Frontend Developer | 컴퓨터과학부 | React · TypeScript',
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

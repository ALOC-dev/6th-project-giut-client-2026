import React from 'react';
import { Animated, Easing, View } from 'react-native';

import { NavChat, NavHome, NavHub, NavMy, NavTeam } from '@/components/icons';
import { color as C } from '@/theme';
import { EASE, useTween } from '../motion';

export const MINI_W = 390;
export const MINI_H = 810;

// One-off preview geometry targets this reference canvas and is proportionally scaled by s().
export const t = (
  size: number,
  weight: '400' | '500' | '600' | '700' | '800',
  textColor: string = C.ink,
  extra?: object,
) => ({ fontSize: size, fontWeight: weight, color: textColor, ...extra });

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
export function s(style: any): any {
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

export type TabKey = 'home' | 'hub';
const PILL_EASE = Easing.bezier(0.2, 1.1, 0.3, 1);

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

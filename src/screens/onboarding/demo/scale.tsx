import { createContext, useContext } from 'react';
import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { color, text, type ColorToken, type TextVariant } from '@/theme';

// 실제 화면 크기(390)를 미리보기 크기로 바꾸는 비율
// 다 그린 화면을 transform으로 줄이면 아이폰에서 글자가 거칠어져서, 처음부터 줄인 크기로 그려요
export const DemoScaleContext = createContext(1);
export const useDemoScale = () => useContext(DemoScaleContext);

// 길이가 아니라서 그대로 두는 숫자
const UNSCALED = new Set(['flex', 'flexGrow', 'flexShrink', 'opacity', 'zIndex', 'aspectRatio']);

/** 스타일 안의 길이를 모두 k배로 바꿔요. */
export function scaleStyle<T extends object>(style: StyleProp<T>, k: number): T {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const scaled = Object.entries(flat).map(([key, value]) => {
    if (key === 'boxShadow' && typeof value === 'string') {
      return [key, value.replace(/(-?[\d.]+)px/g, (_, n: string) => `${Number(n) * k}px`)];
    }
    if (typeof value !== 'number' || UNSCALED.has(key)) return [key, value];
    // 얇은 선이 사라지지 않게 가장 얇은 선보다는 굵게 둬요
    if (/^border.*Width$/.test(key) && value > 0) {
      return [key, Math.max(value * k, StyleSheet.hairlineWidth)];
    }
    return [key, value * k];
  });
  return Object.fromEntries(scaled) as T;
}

type DemoTextProps = Omit<TextProps, 'style'> & {
  variant?: TextVariant;
  tone?: ColorToken;
  style?: StyleProp<TextStyle>;
};

/** 앱 글자 스타일을 미리보기 크기로 그려요. 그림이라 기기 글자 크기 설정은 따르지 않아요. */
export function DemoText({ variant = 'body', tone = 'ink', style, ...rest }: DemoTextProps) {
  const k = useDemoScale();
  return (
    <Text
      {...rest}
      allowFontScaling={false}
      style={scaleStyle<TextStyle>([text[variant], { color: color[tone] }, style], k)}
    />
  );
}

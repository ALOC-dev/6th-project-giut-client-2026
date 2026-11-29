import { color } from '@/theme';

/** 기존 디자인 토큰을 참고 온보딩 코드의 이름에 맞춰 연결해요. */
export const C = {
  brand: color.brand,
  brandStrong: color.brandStrong,
  brandTint: color.brandTint,
  brandGradientStart: color.brandGradientStart,
  ink: color.ink,
  ink2: color.ink,
  body: color.textBody,
  secondary: color.textSecondary,
  muted: color.textMuted,
  grey: color.textMuted,
  faint: color.textFaint,
  line: color.line,
  lineSoft: color.lineSoft,
  surface: color.surfaceMuted,
  white: color.surface,
  frame: color.ink,
  kakao: color.authKakao,
  backgroundStart: color.onboardingBackgroundStart,
  backgroundMiddle: color.onboardingBackgroundMiddle,
  backgroundEnd: color.onboardingBackgroundEnd,
  glowBlue: color.onboardingGlowBlue,
  glowPurple: color.onboardingGlowPurple,
  overlayDim: color.overlayDim,
} as const;

export const FONT = {
  /** 앱에 Pretendard를 등록한 이름. 없으면 시스템 글꼴 */
  family: undefined as string | undefined,
};

export const t = (
  size: number,
  weight: '400' | '500' | '600' | '700' | '800',
  color: string = C.ink,
  extra?: object,
) => ({
  fontSize: size,
  fontWeight: weight,
  color,
  fontFamily: FONT.family,
  ...extra,
});

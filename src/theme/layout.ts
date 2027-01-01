export const space = {
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  4.5: 18,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
} as const;

export const layout = {
  bottomNavigationMinHeight: 64,
  appHeaderHeight: 52,
  minimumTouchTargetSize: 44,
  socialLoginButtonHeight: 46,
  primaryCtaHeight: 56,
  bottomSheetContentBottomPadding: 30,
  bottomSheetHandleWidth: 38,
  bottomSheetCloseButtonSize: 34,
  bottomSheetHeaderGap: 22,
  teamCreateNameBottomPadding: 60,
  chatIncomingMessageMaxWidth: 236,
  chatMessageMaxWidth: 250,
  settingsRowMinHeight: 56,
  switchWidth: 44,
  switchHeight: 26,
  switchKnobSize: 20,
  switchInset: 3,
  notificationIconCircleSize: 40,
  notificationIconSize: 20,
  notificationCloseIconSize: 16,
} as const;

export const radius = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  control: 12,
  card: 14,
  xl: 16,
  '2xl': 20,
  onboardingPhone: 42,
  bottomSheet: 28,
  bubble: 18,
  full: 9999,
} as const;

export const HIT_SLOP_44 = (size: number) => {
  const pad = Math.max(0, Math.round((44 - size) / 2));
  return { top: pad, bottom: pad, left: pad, right: pad };
};

export type SpaceToken = keyof typeof space;
export type RadiusToken = keyof typeof radius;

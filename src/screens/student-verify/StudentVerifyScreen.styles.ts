import { StyleSheet } from 'react-native';

import { color, layout, radius, space, text } from '@/theme';

export const studentVerifyStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  header: {
    height: layout.appHeaderHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.lineSoft,
  },
  backButton: {
    width: layout.minimumTouchTargetSize,
    height: layout.minimumTouchTargetSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...text.titleMd,
    marginLeft: space[1],
  },
  step: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingTop: space[7],
    paddingHorizontal: space[6],
  },
  title: {
    ...text.titleXl,
    fontSize: 26,
    lineHeight: 35,
    letterSpacing: -0.8,
  },
  description: {
    ...text.label,
    fontWeight: '400',
    color: color.textSecondary,
    lineHeight: 24,
    letterSpacing: -0.3,
    marginTop: space[2.5],
  },
  descriptionStrong: {
    fontWeight: '700',
    color: color.ink,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginTop: space[5],
  },
  privacyText: {
    ...text.bodyStrong,
    color: color.rolePlanText,
    letterSpacing: -0.3,
  },
  fieldLabel: {
    ...text.bodyStrong,
    color: color.ink,
    marginTop: space[7],
  },
  emailField: {
    height: layout.primaryCtaHeight,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space[2],
    paddingHorizontal: space[4],
    borderRadius: radius.card,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    backgroundColor: color.surface,
  },
  emailInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    ...text.titleSm,
    fontWeight: '500',
    color: color.ink,
  },
  emailDomain: {
    ...text.titleSm,
    fontWeight: '600',
    color: color.textSecondary,
  },
  helper: {
    ...text.caption,
    color: color.textMuted,
    lineHeight: 20,
    marginTop: space[2],
  },
  linkHint: {
    ...text.caption,
    color: color.textMuted,
    lineHeight: 20,
    marginTop: space[1],
  },
  errorText: {
    color: color.danger,
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
    marginTop: space[5],
  },
  agreementButton: {
    flex: 1,
    minHeight: layout.minimumTouchTargetSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreementText: {
    ...text.body,
    color: color.ink,
    letterSpacing: -0.3,
  },
  required: {
    fontWeight: '700',
    color: color.brand,
  },
  termsLink: {
    minHeight: layout.minimumTouchTargetSize,
    justifyContent: 'center',
    paddingHorizontal: space[1],
  },
  termsText: {
    ...text.caption,
    color: color.textMuted,
    textDecorationLine: 'underline',
  },
  agreementError: {
    ...text.caption,
    color: color.danger,
    marginTop: space[0.5],
  },
  flexibleSpace: {
    flex: 1,
    minHeight: space[6],
  },
  laterButton: {
    alignSelf: 'center',
    minHeight: layout.minimumTouchTargetSize,
    paddingHorizontal: space[2],
    justifyContent: 'center',
  },
  laterText: {
    ...text.bodyStrong,
    color: color.textMuted,
    textDecorationLine: 'underline',
  },
  cta: {
    height: layout.primaryCtaHeight,
    marginTop: space[2],
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    ...text.button,
  },
  codeArea: {
    marginTop: space[8],
  },
  codeRow: {
    flexDirection: 'row',
    gap: space[2],
  },
  codeCell: {
    flex: 1,
    height: 58,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeDigit: {
    ...text.titleXl,
    color: color.ink,
  },
  caret: {
    width: 2,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: color.brand,
  },
  hiddenCodeInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
    pointerEvents: 'none',
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space[3.5],
  },
  timerText: {
    ...text.bodyStrong,
    color: color.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  resendButton: {
    minHeight: layout.minimumTouchTargetSize,
    justifyContent: 'center',
    paddingHorizontal: space[1],
  },
  resendText: {
    ...text.bodyStrong,
    color: color.brand,
  },
  statusText: {
    ...text.caption,
    marginTop: space[1],
  },
  linkLaterButton: {
    marginTop: space[1],
  },
  linkError: {
    ...text.bodyStrong,
    color: color.danger,
    textAlign: 'center',
    marginBottom: space[2],
  },
  done: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: space[6],
  },
  doneTopSpace: {
    flex: 1,
  },
  doneTitle: {
    ...text.titleXl,
    color: color.ink,
    textAlign: 'center',
    marginTop: 48,
  },
  doneDescription: {
    ...text.label,
    fontWeight: '400',
    color: color.textMuted,
    lineHeight: 24,
    textAlign: 'center',
    marginTop: space[2],
  },
  doneBottomSpace: {
    flex: 1.3,
  },
  doneButtonWrap: {
    alignSelf: 'stretch',
  },
});

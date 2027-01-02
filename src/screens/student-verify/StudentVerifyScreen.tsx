import * as Clipboard from 'expo-clipboard';
import { CaretLeftIcon, LockKeyIcon } from 'phosphor-react-native';
import { usePreventRemove } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { SocialProvider } from '@/api';
import { Press, Text } from '@/components/ui';
import { color, duration, useMotion } from '@/theme';

import LinkArt from './LinkArt';
import { studentVerifyStyles as styles } from './StudentVerifyScreen.styles';
import TasselCap from './TasselCap';

export type StudentVerifyStep = 'email' | 'code' | 'link' | 'done';
type CodeStatus = 'idle' | 'sent' | 'sendFailed';

// linkTo: 번호는 맞았지만 이 로그인 수단으로 이미 가입한 계정이 있어서, 그 계정에 연결할 수 있어요
export type StudentVerifyResult =
  { ok: true } | { ok: false; message?: string; linkTo?: SocialProvider };
// needsNewCode: 번호를 확인한 지 오래됐거나 계정 상태가 바뀌어서 학교 이메일부터 다시 확인해야 해요
export type AccountLinkResult =
  { ok: true } | { ok: false; message?: string; needsNewCode?: boolean };

const OK: StudentVerifyResult = { ok: true };
const FAILED: { ok: false; message?: string } = { ok: false };

// 기존 계정의 로그인 수단(existing)과 지금 로그인해서 새로 연결할 수단(adding). 조사까지 붙여 둬요
const LINK_LABELS: Record<SocialProvider, { existing: string; adding: string }> = {
  KAKAO: { existing: '카카오로', adding: 'Apple을' },
  APPLE: { existing: 'Apple로', adding: '카카오를' },
};

type StudentVerifyScreenProps = {
  // verify: 학생 인증. link: 이미 인증한 계정에 다른 로그인을 연결하기 전 본인 확인
  purpose?: 'verify' | 'link';
  schoolName?: string;
  domain?: string;
  startStep?: StudentVerifyStep;
  onExit?: () => void;
  onLater?: () => void;
  onTerms?: () => void;
  onRequestCode?: (email: string) => Promise<StudentVerifyResult>;
  onVerify?: (email: string, code: string) => Promise<StudentVerifyResult>;
  onLinkAccount?: () => Promise<AccountLinkResult>;
  onDone?: (linked: boolean) => void;
  allowRemoval?: boolean;
  topInset?: number;
  bottomInset?: number;
};

const CODE_SECONDS = 300;
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_STANDARD = Easing.bezier(0.25, 0.1, 0.25, 1);
const CHECKBOX_TRANSITION_DURATION = 180;
const CARET_BLINK_INTERVAL = 500;
const DONE_CONTENT_ENTER_DURATION = 500;
const DONE_CONTENT_DELAY = {
  title: 1250,
  description: 1350,
  button: 1450,
} as const;

export default function StudentVerifyScreen({
  purpose = 'verify',
  schoolName = '서울시립대학교',
  domain = 'uos.ac.kr',
  startStep = 'email',
  onExit,
  onLater,
  onTerms,
  onRequestCode,
  onVerify,
  onLinkAccount,
  onDone,
  allowRemoval = false,
  topInset = 0,
  bottomInset = 0,
}: StudentVerifyScreenProps) {
  const [step, setStep] = useState<StudentVerifyStep>(startStep);
  const [localPart, setLocalPart] = useState(startStep === 'email' ? '' : 'giut');
  const [agreed, setAgreed] = useState(startStep !== 'email');
  const [emailFocused, setEmailFocused] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [agreementError, setAgreementError] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(CODE_SECONDS);
  const [codeError, setCodeError] = useState(false);
  const [codeErrorMessage, setCodeErrorMessage] = useState('');
  const [codeStatus, setCodeStatus] = useState<CodeStatus>('idle');
  const [sendFailedMessage, setSendFailedMessage] = useState('');
  const [linkTo, setLinkTo] = useState<SocialProvider | null>(null);
  const [linkError, setLinkError] = useState('');
  const [busy, setBusy] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const codeExpiresAtRef = useRef<number | null>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const codeInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const requestLockRef = useRef(false);
  const requestVersionRef = useRef(0);
  const mountedRef = useRef(true);

  const email = `${localPart}@${domain}`;
  const validLocalPart = /^[A-Za-z0-9._-]{2,}$/.test(localPart);
  const canRequestCode = validLocalPart && agreed && !busy;
  const canVerify = code.length === 6 && secondsLeft > 0 && !busy;

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearStatusTimer = useCallback(() => {
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
  }, []);

  const syncSecondsLeft = useCallback(() => {
    if (codeExpiresAtRef.current === null) return;
    const nextSeconds = Math.max(0, Math.ceil((codeExpiresAtRef.current - Date.now()) / 1000));
    setSecondsLeft(nextSeconds);
  }, []);

  const scheduleTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      syncSecondsLeft();
    }, 1000);
  }, [syncSecondsLeft]);

  const startTimer = useCallback(() => {
    stopTimer();
    codeExpiresAtRef.current = Date.now() + CODE_SECONDS * 1000;
    setSecondsLeft(CODE_SECONDS);
    scheduleTimer();
  }, [scheduleTimer, stopTimer]);

  useEffect(() => {
    mountedRef.current = true;
    if (startStep === 'code') {
      codeExpiresAtRef.current = Date.now() + CODE_SECONDS * 1000;
      scheduleTimer();
    }
    return () => {
      mountedRef.current = false;
      stopTimer();
      clearStatusTimer();
    };
  }, [clearStatusTimer, scheduleTimer, startStep, stopTimer]);

  useEffect(() => {
    if (secondsLeft === 0) stopTimer();
  }, [secondsLeft, stopTimer]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') syncSecondsLeft();
    });
    return () => subscription.remove();
  }, [syncSecondsLeft]);

  const requestCode = useCallback(async () => {
    if (requestLockRef.current) return;
    if (!validLocalPart) {
      setEmailError(
        localPart ? '학교 이메일 아이디를 다시 확인해주세요.' : '학교 이메일을 입력해주세요.',
      );
      setShakeCount((count) => count + 1);
      return;
    }
    if (!agreed) {
      setAgreementError(true);
      return;
    }

    requestLockRef.current = true;
    const requestVersion = ++requestVersionRef.current;
    setBusy(true);
    const result = onRequestCode
      ? await onRequestCode(email).catch((): StudentVerifyResult => FAILED)
      : OK;
    if (!mountedRef.current || requestVersion !== requestVersionRef.current) return;
    requestLockRef.current = false;
    setBusy(false);

    if (!result.ok) {
      setEmailError(result.message || '메일을 보내지 못했어요. 잠시 뒤 다시 시도해주세요.');
      setShakeCount((count) => count + 1);
      return;
    }

    setCode('');
    setCodeError(false);
    setLinkTo(null);
    clearStatusTimer();
    setCodeStatus('idle');
    setStep('code');
    startTimer();
  }, [agreed, clearStatusTimer, email, localPart, onRequestCode, startTimer, validLocalPart]);

  const resendCode = useCallback(async () => {
    if (requestLockRef.current) return;
    clearStatusTimer();
    requestLockRef.current = true;
    const requestVersion = ++requestVersionRef.current;
    setBusy(true);
    const result = onRequestCode
      ? await onRequestCode(email).catch((): StudentVerifyResult => FAILED)
      : OK;
    if (!mountedRef.current || requestVersion !== requestVersionRef.current) return;
    requestLockRef.current = false;
    setBusy(false);

    if (!result.ok) {
      setSendFailedMessage(result.message ?? '');
      setCodeStatus('sendFailed');
      return;
    }

    startTimer();
    setCode('');
    setCodeError(false);
    setCodeStatus('sent');
    statusTimerRef.current = setTimeout(() => {
      statusTimerRef.current = null;
      if (mountedRef.current) setCodeStatus('idle');
    }, 2200);
  }, [clearStatusTimer, email, onRequestCode, startTimer]);

  const verifyCode = useCallback(async () => {
    if (!canVerify || requestLockRef.current) return;
    requestLockRef.current = true;
    const requestVersion = ++requestVersionRef.current;
    setBusy(true);
    const result: StudentVerifyResult = onVerify
      ? await onVerify(email, code).catch((): StudentVerifyResult => FAILED)
      : code !== '000000'
        ? OK
        : FAILED;
    if (!mountedRef.current || requestVersion !== requestVersionRef.current) return;

    if (!result.ok && result.linkTo) {
      requestLockRef.current = false;
      setBusy(false);
      stopTimer();
      clearStatusTimer();
      codeExpiresAtRef.current = null;
      setLinkTo(result.linkTo);
      setLinkError('');
      setStep('link');
      return;
    }

    if (!result.ok) {
      requestLockRef.current = false;
      setBusy(false);
      setCode('');
      setCodeError(true);
      setCodeErrorMessage(result.message ?? '');
      codeInputRef.current?.focus();
      setCodeStatus('idle');
      setShakeCount((count) => count + 1);
      return;
    }

    requestLockRef.current = false;
    setBusy(false);
    stopTimer();
    clearStatusTimer();
    codeExpiresAtRef.current = null;
    setStep('done');
  }, [canVerify, clearStatusTimer, code, email, onVerify, stopTimer]);

  const linkAccount = useCallback(async () => {
    if (!onLinkAccount || requestLockRef.current) return;
    requestLockRef.current = true;
    setBusy(true);
    setLinkError('');
    const result = await onLinkAccount().catch((): AccountLinkResult => FAILED);
    if (!mountedRef.current) return;
    requestLockRef.current = false;
    setBusy(false);

    if (result.ok) {
      setStep('done');
      return;
    }
    if (result.needsNewCode) {
      setCode('');
      setEmailError(result.message || '학교 이메일 인증을 다시 진행해주세요.');
      setStep('email');
      return;
    }
    setLinkError(result.message || '계정을 연결하지 못했어요. 잠시 뒤 다시 시도해주세요.');
  }, [onLinkAccount]);

  const changeCode = useCallback((value: string) => {
    setCode(value.replace(/\D/g, '').slice(0, 6));
    setCodeError(false);
    setCodeStatus('idle');
  }, []);

  const focusCodeInput = useCallback(() => {
    codeInputRef.current?.focus();
  }, []);

  const pasteCode = useCallback(async () => {
    const pasted = await Clipboard.getStringAsync().catch(() => '');
    if (!mountedRef.current || !/\d/.test(pasted)) return;
    changeCode(pasted);
    codeInputRef.current?.focus();
  }, [changeCode]);

  const goBack = useCallback(() => {
    // 연결하는 중에는 로그인한 계정이 바뀌고 있어서 떠나지 않아요
    if (step === 'link' && busy) return;
    if (step === 'code' || step === 'link') {
      requestVersionRef.current += 1;
      requestLockRef.current = false;
      setBusy(false);
      stopTimer();
      clearStatusTimer();
      codeExpiresAtRef.current = null;
      setStep('email');
      setCode('');
      setCodeError(false);
      setCodeStatus('idle');
      return;
    }
    onExit?.();
  }, [busy, clearStatusTimer, onExit, step, stopTimer]);

  usePreventRemove(!allowRemoval && step !== 'done', () => {
    goBack();
  });

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ height: topInset }} />

      {step !== 'done' ? (
        <View style={styles.header}>
          <Press
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
            style={styles.backButton}
          >
            <CaretLeftIcon size={24} color={color.ink} weight="bold" />
          </Press>
          <Text accessibilityRole="header" style={styles.headerTitle}>
            {purpose === 'link' ? '로그인 계정 연결' : '학생 인증'}
          </Text>
        </View>
      ) : null}

      {/* 단계가 바뀔 때 등장 애니메이션을 넣지 않아요. 키보드가 바로 뜨는 코드 단계에서 애니메이션이
          시작 값에 멈춰서, 본문이 하얗게 비거나 옆으로 밀려 보였어요 */}
      {step === 'email' ? (
        <View key="email" style={styles.step}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.title}>
              {purpose === 'link'
                ? '학교 이메일로\n본인 확인하기'
                : '학교 이메일로\n재학생 인증하기'}
            </Text>
            <Text style={styles.description}>
              {purpose === 'link'
                ? '지금 계정에서 인증한 학교 이메일을 입력해주세요.\n다른 이메일로 인증하면 연결할 수 없어요.'
                : '인증하면 프로필을 만들고,\n우리 학교 팀 매칭을 이용할 수 있어요.'}
            </Text>

            <View style={styles.privacyNote}>
              <LockKeyIcon size={18} color={color.rolePlanText} weight="bold" />
              <Text style={styles.privacyText}>학교 이메일은 재학생 인증에만 사용돼요</Text>
            </View>

            <Text nativeID="studentEmailLabel" style={styles.fieldLabel}>
              학교 이메일
            </Text>
            <Shake count={emailError ? shakeCount : 0}>
              <EmailField
                value={localPart}
                domain={domain}
                focused={emailFocused}
                hasError={Boolean(emailError)}
                onChange={(value) => {
                  setLocalPart(value.replace(/@.*$/, '').trim());
                  setEmailError('');
                }}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                onSubmit={requestCode}
              />
            </Shake>
            <Text
              accessibilityLiveRegion={emailError ? 'polite' : 'none'}
              style={[styles.helper, emailError ? styles.errorText : null]}
            >
              {emailError || `${schoolName} 이메일(@${domain})로만 인증할 수 있어요.`}
            </Text>
            {purpose === 'verify' ? (
              <Text style={styles.linkHint}>
                이미 다른 로그인으로 가입했다면, 그때 쓴 학교 이메일로 인증해주세요. 기존 계정에
                연결할 수 있어요.
              </Text>
            ) : null}

            <View style={styles.agreementRow}>
              <Press
                onPress={() => {
                  setAgreed((current) => !current);
                  setAgreementError(false);
                }}
                accessibilityRole="checkbox"
                accessibilityLabel="재학생 정보 수집 및 이용 동의"
                accessibilityState={{ checked: agreed }}
                style={styles.agreementButton}
              >
                <Checkbox checked={agreed} hasError={agreementError} />
                <Text style={styles.agreementText}>
                  <Text style={styles.required}>[필수]</Text> 재학생 정보 수집 및 이용 동의
                </Text>
              </Press>
              <Press
                onPress={onTerms}
                disabled={!onTerms}
                accessibilityRole="link"
                accessibilityLabel="재학생 정보 수집 및 이용 동의 내용 보기"
                style={styles.termsLink}
              >
                <Text style={styles.termsText}>보기</Text>
              </Press>
            </View>
            {agreementError ? (
              <Text accessibilityLiveRegion="polite" style={styles.agreementError}>
                약관에 동의해야 인증할 수 있어요.
              </Text>
            ) : null}

            <View style={styles.flexibleSpace} />
            <Press
              onPress={onLater}
              accessibilityRole="button"
              accessibilityLabel={purpose === 'link' ? '나중에 하기' : '학생 인증 나중에 하기'}
              style={styles.laterButton}
            >
              <Text style={styles.laterText}>
                {purpose === 'link' ? '나중에 하기' : '학생 인증 나중에 하기'}
              </Text>
            </Press>
            <PrimaryCta
              label="인증코드 받기"
              enabled={canRequestCode}
              loading={busy}
              bottomInset={bottomInset}
              onPress={requestCode}
            />
          </ScrollView>
        </View>
      ) : null}

      {step === 'code' ? (
        <View key="code" style={styles.step}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.title}>
              {'메일로 받은\n인증코드를 입력해주세요'}
            </Text>
            <Text style={styles.description}>
              <Text style={styles.descriptionStrong}>{email}</Text>
              {'로\n6자리 코드를 보냈어요.'}
            </Text>

            <Shake count={codeError ? shakeCount : 0} style={styles.codeArea}>
              <Pressable
                accessible={false}
                onPress={focusCodeInput}
                onLongPress={pasteCode}
                style={styles.codeRow}
              >
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <CodeCell
                    key={index}
                    character={code[index] ?? ''}
                    caret={index === code.length && code.length < 6}
                    hasError={codeError}
                  />
                ))}
              </Pressable>
              <TextInput
                ref={codeInputRef}
                value={code}
                onChangeText={changeCode}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                selection={{ start: code.length, end: code.length }}
                autoFocus
                caretHidden
                accessibilityLabel="인증코드 6자리"
                accessibilityHint="메일로 받은 숫자 6자리를 입력해주세요"
                accessibilityValue={{ text: `6자리 중 ${code.length}자리 입력됨` }}
                style={styles.hiddenCodeInput}
              />
            </Shake>

            <View style={styles.timerRow}>
              <Text
                accessibilityLiveRegion={secondsLeft === 0 ? 'polite' : 'none'}
                style={[styles.timerText, secondsLeft === 0 ? styles.errorText : null]}
              >
                {secondsLeft > 0
                  ? `남은 시간 ${formatSeconds(secondsLeft)}`
                  : '시간이 지났어요. 코드를 다시 받아주세요.'}
              </Text>
              <Press
                onPress={resendCode}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ disabled: busy, busy }}
                style={styles.resendButton}
              >
                <Text style={styles.resendText}>코드 다시 받기</Text>
              </Press>
            </View>
            {codeError ? (
              <Text accessibilityLiveRegion="polite" style={[styles.statusText, styles.errorText]}>
                {codeErrorMessage || '코드가 맞지 않아요. 다시 확인해주세요.'}
              </Text>
            ) : null}
            {codeStatus !== 'idle' ? (
              <Text
                accessibilityLiveRegion="polite"
                style={[
                  styles.statusText,
                  { color: codeStatus === 'sendFailed' ? color.danger : color.rolePlanText },
                ]}
              >
                {codeStatus === 'sendFailed'
                  ? sendFailedMessage || '새 코드를 보내지 못했어요. 잠시 뒤 다시 시도해주세요.'
                  : '새 코드를 보냈어요.'}
              </Text>
            ) : null}

            <View style={styles.flexibleSpace} />
            <PrimaryCta
              label="인증하기"
              enabled={canVerify}
              loading={busy}
              bottomInset={bottomInset}
              onPress={verifyCode}
            />
          </ScrollView>
        </View>
      ) : null}

      {step === 'link' && linkTo ? (
        <LinkStep
          purpose={purpose}
          linkTo={linkTo}
          error={linkError}
          loading={busy}
          bottomInset={bottomInset}
          onLink={linkAccount}
          onLater={onLater}
        />
      ) : null}

      {step === 'done' ? (
        <DoneStep
          linkTo={linkTo}
          onStart={() => onDone?.(linkTo !== null)}
          bottomInset={bottomInset}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

function formatSeconds(seconds: number) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function Shake({
  count,
  children,
  style,
}: {
  count: number;
  children: React.ReactNode;
  style?: object;
}) {
  const { reduced } = useMotion();
  const [progress] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!count || reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: duration.d5,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [count, progress, reduced]);

  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            {
              translateX: progress.interpolate({
                inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                outputRange: [0, -6, 5, -3, 2, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function EmailField({
  value,
  domain,
  focused,
  hasError,
  onChange,
  onFocus,
  onBlur,
  onSubmit,
}: {
  value: string;
  domain: string;
  focused: boolean;
  hasError: boolean;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  onSubmit: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(hasError ? 2 : focused ? 1 : 0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: hasError ? 2 : focused ? 1 : 0,
      duration: duration.d1,
      easing: EASE_STANDARD,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [focused, hasError, progress]);

  return (
    <Animated.View
      style={[
        styles.emailField,
        {
          borderColor: progress.interpolate({
            inputRange: [0, 1, 2],
            outputRange: [color.line, color.brand, color.danger],
          }),
        },
      ]}
    >
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        onBlur={onBlur}
        onSubmitEditing={onSubmit}
        placeholder="아이디"
        placeholderTextColor={color.textFaint}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        keyboardType="email-address"
        returnKeyType="next"
        accessibilityLabelledBy="studentEmailLabel"
        accessibilityLabel="학교 이메일 아이디"
        style={styles.emailInput}
      />
      <Text style={styles.emailDomain}>@{domain}</Text>
    </Animated.View>
  );
}

function Checkbox({ checked, hasError }: { checked: boolean; hasError: boolean }) {
  const [progress] = useState(() => new Animated.Value(checked ? 1 : 0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: checked ? 1 : 0,
      duration: CHECKBOX_TRANSITION_DURATION,
      easing: EASE_STANDARD,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [checked, progress]);

  return (
    <Animated.View
      style={[
        styles.checkbox,
        {
          borderColor: checked ? color.brand : hasError ? color.danger : color.textDisabled,
          backgroundColor: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [color.surface, color.brand],
          }),
        },
      ]}
    >
      <Animated.View style={{ opacity: progress }}>
        <Svg width={13} height={13} viewBox="0 0 16 16" fill="none">
          <Path
            d="M3.5 8.5l3 3 6-7"
            stroke={color.surface}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

function CodeCell({
  character,
  caret,
  hasError,
}: {
  character: string;
  caret: boolean;
  hasError: boolean;
}) {
  const { reduced } = useMotion();
  const [blink] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!caret || reduced) {
      blink.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(CARET_BLINK_INTERVAL),
        Animated.timing(blink, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(CARET_BLINK_INTERVAL),
        Animated.timing(blink, { toValue: 1, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [blink, caret, reduced]);

  return (
    <View
      importantForAccessibility="no"
      style={[
        styles.codeCell,
        {
          borderColor: hasError
            ? color.danger
            : caret
              ? color.brand
              : character
                ? color.textDisabled
                : color.line,
          backgroundColor: character ? color.surfaceMuted : color.surface,
        },
      ]}
    >
      {character ? <Text style={styles.codeDigit}>{character}</Text> : null}
      {caret ? <Animated.View style={[styles.caret, { opacity: blink }]} /> : null}
    </View>
  );
}

function PrimaryCta({
  label,
  enabled,
  loading,
  bottomInset,
  onPress,
}: {
  label: string;
  enabled: boolean;
  loading: boolean;
  bottomInset: number;
  onPress: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(enabled ? 1 : 0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: enabled ? 1 : 0,
      duration: duration.d1,
      easing: EASE_STANDARD,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress]);

  return (
    <Press
      onPress={onPress}
      disabled={!enabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled || loading, busy: loading }}
      style={{ marginBottom: bottomInset }}
    >
      <Animated.View
        style={[
          styles.cta,
          {
            backgroundColor: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [color.line, color.brand],
            }),
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={color.surface} />
        ) : (
          <Animated.Text
            style={[
              styles.ctaText,
              {
                color: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [color.textFaint, color.surface],
                }),
              },
            ]}
          >
            {label}
          </Animated.Text>
        )}
      </Animated.View>
    </Press>
  );
}

function LinkStep({
  purpose,
  linkTo,
  error,
  loading,
  bottomInset,
  onLink,
  onLater,
}: {
  purpose: 'verify' | 'link';
  linkTo: SocialProvider;
  error: string;
  loading: boolean;
  bottomInset: number;
  onLink: () => void;
  onLater?: () => void;
}) {
  const { existing, adding } = LINK_LABELS[linkTo];
  return (
    <View style={styles.step}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {purpose === 'link' ? '본인 확인을\n마쳤어요' : `이미 ${existing} 가입한\n계정이 있어요`}
        </Text>
        <Text style={styles.description}>
          {`${purpose === 'link' ? '' : '지금 로그인한 '}${adding} 기존 계정에 연결할까요?\n연결하면 둘 중 무엇으로 로그인해도 같은 계정을 쓸 수 있어요.`}
        </Text>

        <View style={styles.flexibleSpace} />
        <LinkArt existing={linkTo} />
        <View style={styles.flexibleSpace} />
        {error ? (
          <Text accessibilityLiveRegion="polite" style={styles.linkError}>
            {error}
          </Text>
        ) : null}
        <PrimaryCta
          label="기존 계정에 연결하기"
          enabled
          loading={loading}
          bottomInset={0}
          onPress={onLink}
        />
        <Press
          onPress={onLater}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="계정 연결 나중에 하기"
          style={[styles.laterButton, styles.linkLaterButton, { marginBottom: bottomInset }]}
        >
          <Text style={styles.laterText}>나중에 하기</Text>
        </Press>
      </ScrollView>
    </View>
  );
}

function DoneStep({
  linkTo,
  onStart,
  bottomInset,
}: {
  linkTo: SocialProvider | null; // 기존 계정에 연결해서 끝났으면 그 계정의 로그인 수단
  onStart: () => void;
  bottomInset: number;
}) {
  return (
    <View style={styles.done}>
      <View style={styles.doneTopSpace} />
      <TasselCap />
      <RiseIn delay={DONE_CONTENT_DELAY.title}>
        <Text accessibilityRole="header" style={styles.doneTitle}>
          {linkTo ? '계정을 연결했어요' : '재학생 인증을 마쳤어요'}
        </Text>
      </RiseIn>
      <RiseIn delay={DONE_CONTENT_DELAY.description}>
        <Text style={styles.doneDescription}>
          {linkTo
            ? '이제 카카오와 Apple 중 무엇으로 로그인해도\n같은 계정을 쓸 수 있어요.'
            : '이제 기웃의 모든 서비스를\n온전히 이용할 수 있어요.'}
        </Text>
      </RiseIn>
      <View style={styles.doneBottomSpace} />
      <RiseIn delay={DONE_CONTENT_DELAY.button} style={styles.doneButtonWrap}>
        <PrimaryCta
          label="시작하기"
          enabled
          loading={false}
          bottomInset={bottomInset}
          onPress={onStart}
        />
      </RiseIn>
    </View>
  );
}

function RiseIn({
  delay,
  children,
  style,
}: {
  delay: number;
  children: React.ReactNode;
  style?: object;
}) {
  const { reduced } = useMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [delayElapsed, setDelayElapsed] = useState(delay === 0);
  const revealed = reduced || delayElapsed;

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const revealTimer = setTimeout(() => setDelayElapsed(true), delay);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: DONE_CONTENT_ENTER_DURATION,
      delay,
      easing: EASE_OUT,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      clearTimeout(revealTimer);
      animation.stop();
    };
  }, [delay, progress, reduced]);

  return (
    <Animated.View
      pointerEvents={revealed ? 'auto' : 'none'}
      accessibilityElementsHidden={!revealed}
      importantForAccessibility={revealed ? 'auto' : 'no-hide-descendants'}
      style={[
        style,
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

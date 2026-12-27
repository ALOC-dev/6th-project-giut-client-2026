import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getAdminLoginErrorMessage, loginAdmin } from '@/api/admin';
import { GiutMark } from '@/components/brand/GiutMark';
import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { AdminTextField } from './AdminTextField';

// 로그인에 성공하면 세션이 저장되고, 로그인 화면이 알아서 관리자 첫 화면으로 넘겨요
export function AdminLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useMutation({ mutationFn: loginAdmin });

  const ready = email.trim().length > 0 && password.length > 0;
  const disabled = !ready || login.isPending;
  const errorMessage = login.isError ? getAdminLoginErrorMessage(login.error) : null;

  const submit = () => {
    if (disabled) return;
    login.mutate({ email: email.trim(), password });
  };

  return (
    <View style={styles.page}>
      <View style={styles.card} role="form" aria-label="관리자 로그인">
        <View style={styles.brand}>
          <GiutMark width={56} accessible={false} />
          <Text variant="titleXl" role="heading" aria-level={1}>
            기웃 관리자
          </Text>
        </View>

        <AdminTextField
          label="이메일"
          value={email}
          onChangeText={setEmail}
          placeholder="admin@example.com"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={submit}
        />
        <AdminTextField
          label="비밀번호"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          autoCapitalize="none"
          returnKeyType="go"
          onSubmitEditing={submit}
        />

        {errorMessage ? (
          <Text variant="caption" color="danger" role="alert">
            {errorMessage}
          </Text>
        ) : null}

        <Press
          onPress={submit}
          disabled={disabled}
          scaleOnPress={false}
          accessibilityRole="button"
          accessibilityState={{ disabled, busy: login.isPending }}
          style={[styles.submit, { backgroundColor: ready ? color.brand : color.line }]}
        >
          <Text variant="button" color={ready ? 'surface' : 'textFaint'}>
            {login.isPending ? '로그인하는 중…' : '로그인하기'}
          </Text>
        </Press>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    minHeight: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: space[5],
    backgroundColor: color.surfaceSunken,
  },
  card: {
    width: 400,
    maxWidth: '100%',
    gap: space[4],
    paddingTop: 36,
    paddingHorizontal: space[8],
    paddingBottom: space[8],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    boxShadow: '0 10px 28px rgba(25,27,32,0.07)',
  },
  brand: {
    alignItems: 'center',
    gap: space[2.5],
    marginBottom: space[2],
  },
  submit: {
    height: 52,
    marginTop: space[1],
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

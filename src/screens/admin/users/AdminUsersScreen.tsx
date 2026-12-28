import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  useAdminDepartments,
  useChangeUserDepartment,
  useRevokeUniversityVerification,
} from '@/api/admin';
import { Text, Toast, useToast } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { AdminPageHeader } from '../AdminPageHeader';
import { AdminConfirmDialog } from '../ui/AdminConfirmDialog';
import { AdminField } from '../ui/AdminField';
import { AdminInput } from '../ui/AdminInput';
import { AdminSelect } from '../ui/AdminSelect';
import {
  getChangeDepartmentErrorMessage,
  getRevokeVerificationErrorMessage,
  getUserIdError,
  parseUserId,
} from './adminUserModel';

export function AdminUsersScreen() {
  const { show: showToast, props: toastProps } = useToast();

  return (
    <>
      <AdminPageHeader
        title="사용자 관리"
        description="사용자 번호로 학과를 바로잡거나 학교 인증을 취소해요."
      />
      <View style={styles.layout}>
        <ChangeDepartmentCard onDone={showToast} />
        <RevokeVerificationCard onDone={showToast} />
      </View>
      <Toast {...toastProps} bottom={32} />
    </>
  );
}

function ChangeDepartmentCard({ onDone }: { onDone: (message: string) => void }) {
  const [userIdText, setUserIdText] = useState('');
  const [department, setDepartment] = useState('');
  const departments = useAdminDepartments();
  const change = useChangeUserDepartment();

  const userId = parseUserId(userIdText);
  const ready = userId !== null && department !== '' && !change.isPending;
  const options = (departments.data ?? []).map((item) => ({ value: item.code, label: item.name }));

  const submit = () => {
    if (!ready) return;
    change.mutate(
      { userId, department },
      {
        onSuccess: (result) => {
          onDone(`사용자 #${userId}의 학과를 ${result?.name ?? '선택한 학과'}로 바꿨어요.`);
          setUserIdText('');
          setDepartment('');
        },
      },
    );
  };

  return (
    <Card title="학과 바꾸기" description="학과를 잘못 고른 사용자의 학과를 고쳐 줘요.">
      <AdminField label="사용자 번호" error={getUserIdError(userIdText) ?? undefined}>
        <AdminInput
          value={userIdText}
          onChangeText={(text) => {
            setUserIdText(text);
            change.reset();
          }}
          inputMode="numeric"
          placeholder="예: 1024"
          invalid={getUserIdError(userIdText) !== null}
          accessibilityLabel="학과를 바꿀 사용자 번호"
        />
      </AdminField>

      <AdminField
        label="바꿀 학과"
        error={departments.isError ? '학과 목록을 불러오지 못했어요.' : undefined}
      >
        <AdminSelect
          label="바꿀 학과"
          value={department}
          options={options}
          onChange={(value) => {
            setDepartment(value);
            change.reset();
          }}
          placeholder={departments.isPending ? '학과 목록을 불러오는 중…' : '학과를 골라주세요'}
          width="100%"
          height={44}
        />
      </AdminField>
      {departments.isError ? (
        <Text
          role="button"
          variant="caption"
          color="brandStrong"
          style={styles.retry}
          onPress={() => void departments.refetch()}
        >
          학과 목록 다시 불러오기
        </Text>
      ) : null}

      {change.isError ? (
        <Text variant="caption" color="danger" role="alert">
          {getChangeDepartmentErrorMessage(change.error)}
        </Text>
      ) : null}

      <Pressable
        role="button"
        onPress={submit}
        disabled={!ready}
        style={[styles.button, ready ? styles.primary : styles.off]}
      >
        <Text variant="label" color={ready ? 'surface' : 'textFaint'}>
          {change.isPending ? '바꾸는 중…' : '학과 바꾸기'}
        </Text>
      </Pressable>
    </Card>
  );
}

function RevokeVerificationCard({ onDone }: { onDone: (message: string) => void }) {
  const [userIdText, setUserIdText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const revoke = useRevokeUniversityVerification();

  const userId = parseUserId(userIdText);
  const ready = userId !== null && !revoke.isPending;

  const confirm = () => {
    if (userId === null) return;
    revoke.mutate(userId, {
      onSuccess: () => {
        setConfirming(false);
        setUserIdText('');
        onDone(`사용자 #${userId}의 학교 인증을 취소했어요.`);
      },
      onError: () => setConfirming(false),
    });
  };

  return (
    <Card
      title="학교 인증 취소하기"
      description="학교 인증이 풀려서, 다시 인증하기 전까지 학교 인증이 필요한 기능을 쓸 수 없어요."
    >
      <AdminField label="사용자 번호" error={getUserIdError(userIdText) ?? undefined}>
        <AdminInput
          value={userIdText}
          onChangeText={(text) => {
            setUserIdText(text);
            revoke.reset();
          }}
          inputMode="numeric"
          placeholder="예: 1024"
          invalid={getUserIdError(userIdText) !== null}
          accessibilityLabel="학교 인증을 취소할 사용자 번호"
        />
      </AdminField>

      {revoke.isError ? (
        <Text variant="caption" color="danger" role="alert">
          {getRevokeVerificationErrorMessage(revoke.error)}
        </Text>
      ) : null}

      <Pressable
        role="button"
        onPress={() => setConfirming(true)}
        disabled={!ready}
        style={({ hovered }) => [
          styles.button,
          styles.outline,
          hovered && ready && styles.outlineHover,
        ]}
      >
        <Text variant="label" color={ready ? 'danger' : 'textFaint'}>
          인증 취소하기
        </Text>
      </Pressable>

      <AdminConfirmDialog
        visible={confirming}
        title="학교 인증을 취소할까요?"
        description={`사용자 #${userId ?? ''}의 학교 인증이 풀려요. 계정·프로필·팀은 그대로고, 다시 인증하면 이전처럼 쓸 수 있어요.`}
        confirmLabel="인증 취소하기"
        loading={revoke.isPending}
        onConfirm={confirm}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.card} role="region" aria-label={title}>
      <View style={styles.cardHead}>
        <Text variant="titleMd" role="heading" aria-level={2}>
          {title}
        </Text>
        <Text variant="caption" color="textSecondary">
          {description}
        </Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  layout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: space[4],
  },
  card: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 360,
    gap: space[3.5],
    paddingHorizontal: space[6],
    paddingVertical: space[5],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    ...shadow.card,
  },
  cardHead: { gap: space[1] },
  retry: { alignSelf: 'flex-start', fontWeight: '700', textDecorationLine: 'underline' },
  button: {
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: color.brand },
  off: { backgroundColor: color.line },
  outline: { borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  outlineHover: { backgroundColor: color.surfaceSubtle },
});

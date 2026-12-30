import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useCompetitionSchedules } from '@/api';
import { useAllProfileRoles } from '@/api/profile';
import { useCreateTeamInvitation, useMyTeams, useTeamDetail, type MyTeam } from '@/api/team';
import { BottomSheet, Button, ErrorView, LoadingView, Press, Text } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { toRoleLookup } from '@/screens/contest-detail/recruitingTeam';
import { isCompetitionOver } from '@/screens/myteam';
import { color, radius, role, space, text } from '@/theme';

import {
  getProposeErrorMessage,
  pickDefaultRoleCode,
  PROPOSE_MESSAGE_MAX_LENGTH,
  toLeaderCompetitionIds,
  toProposableTeams,
  toProposeRoleOptions,
} from './proposeModel';

const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

export type ProposeTeamSheetProps = {
  visible: boolean;
  onClose: () => void;
  inviteeUserId: number;
  nickname: string;
  // 상대 프로필의 세부 역할 코드. 같은 분야를 먼저 골라 둬요
  targetRoleCodes: string[];
  onSent: () => void;
};

/** 다른 사람에게 내가 팀장인 팀에 합류해 달라고 제안하는 시트. 팀, 분야, 한마디를 골라 보내요. */
export function ProposeTeamSheet({
  visible,
  onClose,
  inviteeUserId,
  nickname,
  targetRoleCodes,
  onSent,
}: ProposeTeamSheetProps) {
  const myTeams = useMyTeams();
  const roles = useAllProfileRoles();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const now = useNow().getTime();

  // 접수가 끝난 공모전의 팀에는 제안할 수 없어서 공모전마다 마감일을 받아요
  const competitionIds = useMemo(
    () => (myTeams.data ? toLeaderCompetitionIds(myTeams.data) : []),
    [myTeams.data],
  );
  const { schedules, settled } = useCompetitionSchedules(competitionIds);
  const teams = useMemo(() => {
    if (!myTeams.data || !settled) return null;
    const overIds = new Set(
      competitionIds.filter((id) => isCompetitionOver(schedules.get(id), now)),
    );
    return toProposableTeams(myTeams.data, overIds);
  }, [myTeams.data, settled, competitionIds, schedules, now]);

  const [pickedTeamId, setPickedTeamId] = useState<number | null>(null);
  const team = teams?.find((item) => item.teamId === pickedTeamId) ?? teams?.[0] ?? null;

  const [message, setMessage] = useState('');
  // 실패 문구는 보낸 팀과 함께 기억해요. 실패한 뒤 목록이 바뀌어 다른 팀이 골라지면 문구를 숨겨요
  const [failure, setFailure] = useState<{ teamId: number; message: string } | null>(null);
  const [pickedRoleCode, setPickedRoleCode] = useState<string | null>(null);
  const detail = useTeamDetail(team?.teamId ?? 0, { enabled: team !== null });
  const roleOptions = useMemo(
    () =>
      detail.data && detail.data.status === 'RECRUITING'
        ? toProposeRoleOptions(detail.data.recruitments, roleLookup)
        : [],
    [detail.data, roleLookup],
  );
  const roleCode = roleOptions.some((option) => option.roleCode === pickedRoleCode)
    ? pickedRoleCode
    : pickDefaultRoleCode(roleOptions, targetRoleCodes);

  const { mutate: send, isPending: sending } = useCreateTeamInvitation();
  const submit = () => {
    if (!team || !roleCode || sending) return;
    setFailure(null);
    const teamId = team.teamId;
    const trimmed = message.trim();
    send(
      {
        teamId: team.teamId,
        request: { inviteeUserId, roleCode, ...(trimmed ? { message: trimmed } : {}) },
      },
      {
        onSuccess: onSent,
        onError: (error) => setFailure({ teamId, message: getProposeErrorMessage(error) }),
      },
    );
  };

  const errorMessage = failure && failure.teamId === team?.teamId ? failure.message : null;

  const close = () => {
    if (!sending) onClose();
  };

  const loading = (!teams && !myTeams.isError) || (!roles.data && !roles.isError);
  const empty = teams !== null && teams.length === 0;

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title="팀 제안 보내기"
      accessibilityLabel="팀 제안 보내기"
      avoidKeyboard
      contentStyle={styles.content}
      footer={
        empty || loading || myTeams.isError ? (
          <Button label="닫기" variant="secondary" onPress={close} />
        ) : (
          <View style={styles.footer}>
            {errorMessage ? (
              <Text variant="caption" color="danger" accessibilityRole="alert">
                {errorMessage}
              </Text>
            ) : null}
            <Button
              label="제안 보내기"
              onPress={submit}
              disabled={!team || !roleCode}
              loading={sending}
            />
          </View>
        )
      }
    >
      {myTeams.isError ? (
        <ErrorView
          variant="section"
          title="내 팀을 불러오지 못했어요"
          onRetry={() => void myTeams.refetch()}
          retryAccessibilityLabel="내 팀 다시 불러오기"
        />
      ) : loading ? (
        <LoadingView variant="section" accessibilityLabel="내 팀 불러오는 중" />
      ) : empty ? (
        <View style={styles.empty}>
          <Text variant="titleSm">제안할 수 있는 팀이 없어요</Text>
          <Text variant="caption" color="textMuted" style={styles.center}>
            모집 중인 팀의 팀장만 합류를 제안할 수 있어요.
          </Text>
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          <Text variant="body" color="textBody">
            {nickname}님에게 함께하자고 제안해요.
          </Text>

          <Section title="팀">
            {teams?.map((item) => (
              <TeamOption
                key={item.teamId}
                team={item}
                selected={item.teamId === team?.teamId}
                disabled={sending}
                onPress={() => {
                  setPickedTeamId(item.teamId);
                  setPickedRoleCode(null);
                  setFailure(null);
                }}
              />
            ))}
          </Section>

          <Section title="분야">
            <RoleOptions
              status={detail.isError ? 'error' : detail.data ? 'ready' : 'loading'}
              recruiting={detail.data?.status === 'RECRUITING'}
              options={roleOptions}
              selected={roleCode}
              disabled={sending}
              onRetry={() => void detail.refetch()}
              onSelect={(code) => {
                setPickedRoleCode(code);
                setFailure(null);
              }}
            />
          </Section>

          <Section title="한마디" hint="선택">
            <View style={styles.messageBox}>
              <TextInput
                value={message}
                onChangeText={setMessage}
                maxLength={PROPOSE_MESSAGE_MAX_LENGTH}
                multiline
                editable={!sending}
                placeholder="팀을 소개하고 함께하고 싶은 이유를 적어주세요"
                placeholderTextColor={color.textDisabled}
                selectionColor={color.brand}
                accessibilityLabel="제안 한마디"
                accessibilityHint={`선택, 최대 ${PROPOSE_MESSAGE_MAX_LENGTH}자`}
                style={styles.messageInput}
              />
              <Text
                variant="caption"
                color="textFaint"
                style={styles.counter}
                importantForAccessibility="no"
                accessibilityElementsHidden
              >
                {message.length}/{PROPOSE_MESSAGE_MAX_LENGTH}
              </Text>
            </View>
          </Section>
        </ScrollView>
      )}
    </BottomSheet>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitle}>
        <Text variant="label">{title}</Text>
        {hint ? (
          <Text variant="caption" color="textMuted">
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function TeamOption({
  team,
  selected,
  disabled,
  onPress,
}: {
  team: MyTeam;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={`${team.name}, ${team.competitionTitle}`}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <View style={styles.optionCopy}>
        <Text variant="label" numberOfLines={1}>
          {team.name}
        </Text>
        <Text variant="meta" color="textMuted" numberOfLines={1}>
          {team.competitionTitle}
        </Text>
      </View>
      <Radio selected={selected} />
    </Press>
  );
}

function RoleOptions({
  status,
  recruiting,
  options,
  selected,
  disabled,
  onRetry,
  onSelect,
}: {
  status: 'loading' | 'error' | 'ready';
  recruiting: boolean;
  options: ReturnType<typeof toProposeRoleOptions>;
  selected: string | null;
  disabled: boolean;
  onRetry: () => void;
  onSelect: (roleCode: string) => void;
}) {
  if (status === 'loading') {
    return <LoadingView variant="section" accessibilityLabel="모집 분야 불러오는 중" />;
  }
  if (status === 'error') {
    return (
      <ErrorView
        variant="section"
        title="모집 분야를 불러오지 못했어요"
        onRetry={onRetry}
        retryAccessibilityLabel="모집 분야 다시 불러오기"
      />
    );
  }
  if (!recruiting || options.length === 0) {
    return (
      <Text variant="caption" color="textSecondary" style={styles.notice}>
        {recruiting ? '모든 자리가 찼어요.' : '모집이 마감된 팀이에요.'}
      </Text>
    );
  }

  return (
    <>
      {options.map((option) => {
        const checked = option.roleCode === selected;
        return (
          <Press
            key={option.roleCode}
            onPress={() => onSelect(option.roleCode)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked, disabled }}
            accessibilityLabel={`${option.label}, ${option.remaining}자리 남음`}
            style={[styles.option, checked && styles.optionSelected]}
          >
            <View style={[styles.dot, { backgroundColor: role[option.role].base }]} />
            <View style={styles.optionCopy}>
              <Text variant="label" numberOfLines={1}>
                {option.label}
              </Text>
              <Text variant="meta" color="textMuted">
                {option.remaining}자리 남음
              </Text>
            </View>
            <Radio selected={checked} />
          </Press>
        );
      })}
    </>
  );
}

function Radio({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected ? <View style={styles.radioDot} /> : null}
    </View>
  );
}

const RADIO_SIZE = 20;

const styles = StyleSheet.create({
  content: { flexShrink: 1 },
  scroll: { gap: space[5], paddingBottom: space[2] },
  footer: { gap: space[2] },
  empty: { alignItems: 'center', gap: space[2], paddingVertical: space[8] },
  center: { textAlign: 'center' },
  section: { gap: space[2] },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space[1.5] },
  option: {
    minHeight: 60,
    paddingVertical: space[2.5],
    paddingHorizontal: space[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: color.lineSoft,
    backgroundColor: color.surface,
  },
  optionSelected: { borderColor: color.brand, backgroundColor: color.brandTint },
  optionCopy: { flex: 1, gap: space[0.5] },
  dot: { width: 8, height: 8, borderRadius: radius.full },
  radio: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: color.brand },
  radioDot: { width: 10, height: 10, borderRadius: radius.full, backgroundColor: color.brand },
  notice: {
    padding: space[4],
    borderRadius: radius.lg,
    backgroundColor: color.surfaceMuted,
  },
  messageBox: {
    minHeight: 112,
    paddingHorizontal: space[4],
    paddingTop: space[3],
    paddingBottom: space[2],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.surface,
  },
  messageInput: {
    ...text.body,
    flex: 1,
    minHeight: 64,
    padding: 0,
    color: color.ink,
    textAlignVertical: 'top',
  },
  counter: { alignSelf: 'flex-end' },
});

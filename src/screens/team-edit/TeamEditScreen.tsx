import { usePreventRemove } from 'expo-router';
import { XIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TeamDetail, UpdateTeamRequest } from '@/api/team';
import { Button, Press, Text } from '@/components/ui';
import { confirmLeave } from '@/screens/profile-edit/confirmLeave';
import { CountedTextArea } from '@/screens/profile-edit/CountedTextArea';
import { FormField } from '@/screens/profile-edit/FormField';
import { RoleField } from '@/screens/profile-edit/RoleField';
import type { RoleOptions } from '@/screens/profile-edit/roles';
import { TeamActivityFields } from '@/screens/team-create/TeamActivityFields';
import { SectionDivider } from '@/screens/team-create/TeamCreateParts';
import { MAX_DESCRIPTION_LENGTH, MAX_TEAM_NAME_LENGTH } from '@/screens/team-create/constants';
import { color, shadow, space } from '@/theme';

import { confirmDeleteTeam } from './confirmDeleteTeam';
import { isTeamEditFormComplete, toTeamEditForm, toUpdateTeamRequest } from './teamEditForm';
import { TeamNameField } from './TeamNameField';

const REVEAL_MARGIN = space[6];

type TeamEditScreenProps = {
  team: TeamDetail;
  roleOptions: RoleOptions; // 큰 역할별로 고를 수 있는 세부 역할
  onClose: () => void;
  onSave: (request: UpdateTeamRequest) => Promise<void>;
  onDelete: () => Promise<void>; // 삭제 요청만 해요. 성공하면 onDeleted로 화면을 닫아요
  onDeleted: () => void;
};

function showAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

const alertSaveFailed = () => showAlert('저장하지 못했어요', '잠시 후 다시 시도해 주세요');
const alertDeleteFailed = () => showAlert('삭제하지 못했어요', '잠시 후 다시 시도해 주세요');

// 팀 정보 수정 (팀장). 모양과 나가기 확인은 프로필 편집과 같아요
export function TeamEditScreen({
  team,
  roleOptions,
  onClose,
  onSave,
  onDelete,
  onDeleted,
}: TeamEditScreenProps) {
  const insets = useSafeAreaInsets();

  // 화면이 열릴 때의 팀을 기준으로 써요. 열린 뒤 팀 정보를 새로 받아 와도
  // 폼과 요청이 같은 값을 기준으로 삼게 해요
  const [baseTeam] = useState(team);
  const [initialForm] = useState(() => toTeamEditForm(baseTeam, roleOptions));
  const [form, setForm] = useState(initialForm);
  const isChanged = JSON.stringify(form) !== JSON.stringify(initialForm);
  const canSave = isChanged && isTeamEditFormComplete(form);

  // 저장하거나 삭제하는 중에는 다른 버튼과 나가기를 막아요
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = saving || deleting;
  const busyRef = useRef(false);

  // 바꾼 내용이 있으면 나가기 전에 물어봐요
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(busy || (isChanged && !leaving), ({ repeat }) => {
    if (busyRef.current) return;
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    });
  });

  const handleSave = async () => {
    if (busyRef.current || !canSave) return;
    busyRef.current = true;
    setSaving(true);

    try {
      await onSave(toUpdateTeamRequest(baseTeam, form));
    } catch {
      busyRef.current = false;
      setSaving(false);
      alertSaveFailed();
      return;
    }

    busyRef.current = false;
    setSaving(false);
    setLeaving(true);
    disablePrevention();
    onClose();
  };

  const runDelete = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setDeleting(true);
    try {
      await onDelete();
    } catch {
      busyRef.current = false;
      setDeleting(false);
      alertDeleteFailed();
      return;
    }
    // 화면이 닫힐 때까지 버튼을 누를 수 없는 채로 두고, 나가기 확인 없이 나가요
    // 이동이 늦어져도 지운 팀을 다시 저장하거나 삭제할 수 없어요
    setLeaving(true);
    disablePrevention();
    onDeleted();
  };

  const handleDelete = () => {
    if (busyRef.current) return;
    confirmDeleteTeam(() => void runDelete());
  };

  // 새로 열린 세부 역할 상자가 아래 버튼에 가려지면 보이도록 스크롤해요 (프로필 편집과 같아요)
  const { height: windowHeight } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const bottomBarHeight = useRef(0);
  const revealBottom = (bottomInWindow: number) => {
    const visibleBottom = windowHeight - bottomBarHeight.current - REVEAL_MARGIN;
    const overflow = bottomInWindow - visibleBottom;
    if (overflow <= 0) return;
    scrollRef.current?.scrollTo({ y: scrollY.current + overflow, animated: true });
  };

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onClose}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="닫기"
          accessibilityState={{ disabled: busy }}
          style={S.closeButton}
        >
          <XIcon size={24} color={color.ink} />
        </Press>
      </View>

      {/* iOS는 키보드 높이만큼 아래를 비워요. 안드로이드는 화면이 알아서 줄어들어요 */}
      <KeyboardAvoidingView style={S.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={S.content}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            scrollY.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
        >
          <Text variant="titleXl" accessibilityRole="header">
            팀 정보 수정
          </Text>

          <FormField label="팀 이름">
            <TeamNameField
              value={form.name}
              onChangeText={(name) => setForm((current) => ({ ...current, name }))}
              maxLength={MAX_TEAM_NAME_LENGTH}
            />
          </FormField>

          <FormField label="팀장 역할" hint="세부 역할 1개 선택">
            <RoleField
              single
              options={roleOptions}
              value={form.leaderRole}
              onChange={(leaderRole) => setForm((current) => ({ ...current, leaderRole }))}
              onReveal={revealBottom}
            />
          </FormField>

          <SectionDivider />

          <TeamActivityFields
            value={form.activity}
            onChange={(patch) =>
              setForm((current) => ({ ...current, activity: { ...current.activity, ...patch } }))
            }
          />

          <SectionDivider />

          <FormField label="팀 소개">
            <CountedTextArea
              value={form.description}
              onChangeText={(description) => setForm((current) => ({ ...current, description }))}
              maxLength={MAX_DESCRIPTION_LENGTH}
              label="팀 소개"
              placeholder="어떤 팀인지, 어떤 팀원을 찾는지 적어주세요."
            />
          </FormField>

          <SectionDivider />

          <Press
            onPress={handleDelete}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="팀 삭제 하기"
            accessibilityState={{ disabled: busy, busy: deleting }}
            style={S.deleteButton}
          >
            <Text variant="label" color="danger">
              {deleting ? '삭제하는 중' : '팀 삭제 하기'}
            </Text>
          </Press>
        </ScrollView>
      </KeyboardAvoidingView>

      <View
        style={[S.bottomBar, { paddingBottom: Math.max(insets.bottom, space[3]) }]}
        onLayout={(e) => {
          bottomBarHeight.current = e.nativeEvent.layout.height;
        }}
      >
        <Button
          label="수정 완료"
          disabled={!canSave || deleting}
          loading={saving}
          onPress={handleSave}
          style={canSave && S.saveButton}
        />
      </View>
    </View>
  );
}

const CLOSE_BUTTON_SIZE = 44;

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  body: {
    flex: 1,
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: space[2],
  },
  closeButton: {
    width: CLOSE_BUTTON_SIZE,
    height: CLOSE_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: space[5],
    paddingBottom: space[8],
    gap: space[6],
  },
  bottomBar: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
    backgroundColor: color.surface,
  },
  deleteButton: {
    minHeight: CLOSE_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    ...shadow.brand,
  },
});

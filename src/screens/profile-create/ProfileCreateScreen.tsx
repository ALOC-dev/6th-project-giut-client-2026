import { usePreventRemove } from 'expo-router';
import { CaretLeftIcon, XIcon } from 'phosphor-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CreateMyProfileRequest } from '@/api/profile';
import { getImageUploadErrorText } from '@/api/upload';
import { Button, Press, Text } from '@/components/ui';
import type { ProfileTag } from '@/screens/mypage/myProfile';
import {
  confirmLeave,
  ProfilePhotoSheet,
  useProfilePhoto,
  type ActivityStatus,
  type College,
  type Department,
  type RoleOptions,
  type RoleSelection,
} from '@/screens/profile-edit';
// TODO: 팀 만들기와 같이 쓰도록 src/components로 옮기기 (팀 만들기 담당과 상의)
import { StepTransition } from '@/screens/team-create/TeamCreateParts';
import { color, space } from '@/theme';

import { ProfileCreateDone, ProfileCreateDoneActions } from './ProfileCreateDone';
import { toCreateProfileRequest } from './profileCreateRequest';
import { StepBio } from './StepBio';
import { StepDepartment } from './StepDepartment';
import { StepName } from './StepName';
import { StepPhoto } from './StepPhoto';
import { StepProgress } from './StepProgress';
import { StepRole } from './StepRole';
import { StepSkill } from './StepSkill';
import { PROFILE_CREATE_STEPS, STEP_COUNT, type ProfileCreateStepKey } from './steps';

export type CreateProfileResult = 'created' | 'verification-required';

const LEAVE_TEXT = {
  title: '프로필 만들기를 그만둘까요?',
  message: '입력한 내용은 저장되지 않아요',
  cancel: '계속 만들기',
};

type ProfileCreateScreenProps = {
  colleges: College[]; // 단과대별로 고를 수 있는 학과
  roleOptions: RoleOptions; // 큰 역할별로 고를 수 있는 세부 역할
  skillOptions: ProfileTag[]; // 고를 수 있는 기술 스택
  // 직접 입력한 기술 스택 추가. 실패하면 던지고, 안내는 기술 스택 선택이 해요
  onCreateSkill: (name: string, relatedRoleCodes: string[]) => Promise<ProfileTag>;
  // 휴대폰 안의 사진을 압축해서 올리고 저장할 imageUrl을 돌려줘요. 만들기를 눌렀을 때만 불러요
  onUploadPhoto: (localUri: string) => Promise<string>;
  // 프로필 만들기 요청. 다시 시도하면 될 수 있는 실패는 던지고, 안내는 이 화면이 해요
  // 학생 인증이 안 돼서 다시 시도해도 안 되는 경우는 'verification-required'를 돌려줘요
  onCreateProfile: (request: CreateMyProfileRequest) => Promise<CreateProfileResult>;
  onPressVerify: () => void; // 학생 인증 화면으로
  // 1단계에서 나가기. 이름을 입력했으면 이 화면이 확인 창을 먼저 띄워요
  onPressExit: () => void;
  onPressPortfolio: () => void;
  onPressHome: () => void;
  homeLabel?: string; // 완성 화면 아래 버튼 문구
};

// 프로필 만들기. 이름 → 학과·학년 → 역할 → 기술 스택 → 자기소개 → 사진·상태 → 완성
export function ProfileCreateScreen({
  colleges,
  roleOptions,
  skillOptions,
  onCreateSkill,
  onUploadPhoto,
  onCreateProfile,
  onPressVerify,
  onPressExit,
  onPressPortfolio,
  onPressHome,
  homeLabel,
}: ProfileCreateScreenProps) {
  const insets = useSafeAreaInsets();

  // 1~6은 입력 단계, 7은 완성 화면
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<'right' | 'left'>('right');
  const completed = step > STEP_COUNT;
  const current = PROFILE_CREATE_STEPS[Math.min(step, STEP_COUNT) - 1];

  const moveTo = (next: number) => {
    setDirection(next > step ? 'right' : 'left');
    setStep(next);
  };

  const [name, setName] = useState('');
  const [department, setDepartment] = useState<Department>();
  const [grade, setGrade] = useState<number>();
  const [roleSelection, setRoleSelection] = useState<RoleSelection>({
    primaryKeys: [],
    roles: [],
  });
  const [skills, setSkills] = useState<ProfileTag[]>([]);
  const [bio, setBio] = useState('');
  const [activityStatus, setActivityStatus] = useState<ActivityStatus>('LOOKING_FOR_TEAM');
  // 사진은 고를 때 미리보기만 하고, 마지막에 만들기를 누를 때 올려요 (처음엔 사진이 없어요)
  const photo = useProfilePhoto(null, onUploadPhoto);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  // 프로필 만들기 요청을 보내는 중. 두 번 보내지 않게, 그동안은 단계도 못 옮겨요
  // state는 버튼 모양(로딩)용이고, 화면이 다시 그려지기 전의 빠른 두 번 누름은 ref로 막아요
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // 화면을 떠나려 할 때(안드로이드 뒤로 가기, 1단계 나가기 버튼)
  // 2단계부터는 이전 단계로, 1단계에서 입력한 게 있으면 확인 창을 띄워요
  const [leaving, setLeaving] = useState(false);
  // 학생 인증 화면으로 가는 중. 뒤로 가기 막기가 풀린 뒤에 이동해요
  const [goingToVerify, setGoingToVerify] = useState(false);
  const hasInput = name.trim().length > 0;
  const preventLeave = !completed && !leaving && !goingToVerify && (step > 1 || hasInput);
  usePreventRemove(preventLeave, ({ repeat }) => {
    if (submitting) return;
    if (step > 1) {
      moveTo(step - 1);
      return;
    }
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    }, LEAVE_TEXT);
  });

  // 막기를 푼 화면이 그려진 뒤에 이동해야 이동이 막히지 않아요 (학생 인증 라우트와 같은 방식)
  useEffect(() => {
    if (goingToVerify) onPressVerify();
  }, [goingToVerify, onPressVerify]);

  const alertNeedVerification = () =>
    Alert.alert('학생 인증이 필요해요', '학생 인증을 마치면 프로필을 만들 수 있어요', [
      { text: '닫기', style: 'cancel' },
      { text: '인증하러 가기', onPress: () => setGoingToVerify(true) },
    ]);

  // 단계마다 다음 버튼이 켜지는 조건
  const canContinueByStep: Partial<Record<ProfileCreateStepKey, boolean>> = {
    name: hasInput,
    department: department !== undefined && grade !== undefined,
    // 세부 역할을 하나 이상 골라야 해요 (처음 고른 세부 역할이 프로필 색이 돼요)
    role: roleSelection.roles.length > 0,
    // 기술은 건너뛸 수 있어서, 다음은 하나 이상 골랐을 때만 켜고 나중에 할게요로 넘어가요
    skill: skills.length > 0,
    bio: bio.trim().length > 0,
  };
  const canContinue = canContinueByStep[current.key] ?? true;

  const handleNext = async () => {
    if (!canContinue || submitting) return;
    if (step < STEP_COUNT) {
      moveTo(step + 1);
      return;
    }

    // 마지막 단계: 프로필을 만들고, 성공하면 완성 화면으로
    // 학과와 학년은 2단계에서 골라야 넘어오지만, 타입에는 없을 수도 있어서 한 번 더 확인해요
    if (!department || grade === undefined || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    // 1. 고른 사진이 있으면 먼저 올려요. 올리기에 실패하면 만들지 않아요
    // 올리기는 됐는데 만들기만 실패했다면, 다시 누를 때 다시 올리지 않고 받은 주소를 써요
    let profileImageUrl: string | null;
    try {
      profileImageUrl = await photo.resolveUrl();
    } catch (error) {
      submittingRef.current = false;
      setSubmitting(false);
      const { title, message } = getImageUploadErrorText(error);
      Alert.alert(title, message);
      return;
    }

    // 2. 올린 사진 주소(imageUrl)로 프로필을 만들어요
    try {
      const result = await onCreateProfile(
        toCreateProfileRequest(
          {
            name,
            department,
            grade,
            roleSelection,
            skills,
            bio,
            activityStatus,
          },
          profileImageUrl,
        ),
      );
      if (result === 'verification-required') {
        alertNeedVerification();
        return;
      }
      moveTo(step + 1);
    } catch {
      Alert.alert('프로필을 만들지 못했어요', '잠시 후 다시 시도해 주세요');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // 나중에 할게요: 고르지 않아도 다음 단계로 넘어가요. 이미 고른 건 그대로 둬요
  const handleSkip = () => moveTo(step + 1);

  const renderStep = () => {
    switch (current.key) {
      case 'name':
        return <StepName value={name} onChange={setName} onSubmit={() => void handleNext()} />;
      case 'department':
        return (
          <StepDepartment
            colleges={colleges}
            department={department}
            grade={grade}
            onChangeDepartment={setDepartment}
            onChangeGrade={setGrade}
          />
        );
      case 'role':
        return <StepRole options={roleOptions} value={roleSelection} onChange={setRoleSelection} />;
      case 'skill':
        return (
          <StepSkill
            options={skillOptions}
            value={skills}
            onChange={setSkills}
            // 역할 단계에서 세부 역할을 하나 이상 골라야 넘어오니, 여기서는 항상 세부 역할이 있어요
            onCreate={(name) => onCreateSkill(name, roleSelection.roles)}
          />
        );
      case 'bio':
        return <StepBio value={bio} onChange={setBio} />;
      case 'photo':
        return (
          <StepPhoto
            photoUrl={photo.preview}
            onPressEditPhoto={() => setPhotoSheetOpen(true)}
            roleSelection={roleSelection}
            activityStatus={activityStatus}
            onChangeActivityStatus={setActivityStatus}
          />
        );
    }
  };

  const stepContent = completed ? <ProfileCreateDone name={name.trim()} /> : renderStep();

  return (
    // 입력 칸 밖의 빈 곳(제목 영역 포함)을 누르면 어느 단계에서든 키보드가 내려가요
    // 버튼이나 목록은 자기 동작을 하고, 스크린리더에는 화면 전체가 버튼으로 읽히지 않게 해요
    <Pressable
      style={[S.screen, { paddingTop: insets.top }]}
      onPress={Keyboard.dismiss}
      accessible={false}
    >
      {!completed && (
        <View style={S.header}>
          <View style={S.topBar}>
            {/* 1단계는 나가기, 2단계부터는 이전 단계로 */}
            {step > 1 ? (
              <Press
                onPress={() => moveTo(step - 1)}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityLabel="이전 단계로 이동"
                style={S.backButton}
              >
                <CaretLeftIcon size={24} color={color.ink} />
              </Press>
            ) : (
              <Press
                onPress={onPressExit}
                accessibilityRole="button"
                accessibilityLabel="프로필 만들기 나가기"
                style={S.backButton}
              >
                <XIcon size={24} color={color.ink} />
              </Press>
            )}
            <Text variant="bodyStrong">프로필 만들기</Text>
          </View>

          <StepProgress step={step} total={STEP_COUNT} />

          <View style={S.heading}>
            <View style={S.titleRow}>
              <Text variant="titleXl" accessibilityRole="header" style={S.title}>
                {current.title}
              </Text>
              <Text variant="caption" color="textMuted">
                {step} / {STEP_COUNT}
              </Text>
            </View>
            {'description' in current && (
              <Text variant="caption" color="textMuted">
                {current.description}
              </Text>
            )}
          </View>
        </View>
      )}

      {/* iOS는 키보드가 올라오면 다음 버튼도 키보드 위로 같이 올라가요 */}
      <KeyboardAvoidingView
        style={S.keyboardArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={S.body}>
          <StepTransition key={step} direction={direction}>
            {stepContent}
          </StepTransition>
        </View>

        <View style={[S.footer, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
          {completed ? (
            <ProfileCreateDoneActions
              onPressPortfolio={onPressPortfolio}
              onPressHome={onPressHome}
              homeLabel={homeLabel}
            />
          ) : (
            <>
              {'skippable' in current && (
                <Button label="나중에 할게요" variant="link" onPress={handleSkip} />
              )}
              <Button
                label={step === STEP_COUNT ? '프로필 완성하기' : '다음'}
                disabled={!canContinue}
                loading={submitting}
                onPress={() => void handleNext()}
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>

      <ProfilePhotoSheet
        visible={photoSheetOpen}
        onClose={() => setPhotoSheetOpen(false)}
        onPick={photo.select}
        // 고른 사진이 있을 때만 보여요
        onPressDefault={photo.preview ? photo.selectDefault : undefined}
      />
    </Pressable>
  );
}

const BACK_BUTTON_SIZE = 44;

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  header: {
    paddingHorizontal: space[5],
    gap: space[2],
  },
  topBar: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    left: -space[3],
    width: BACK_BUTTON_SIZE,
    height: BACK_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    marginTop: space[4],
    gap: space[1.5],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space[3],
  },
  title: {
    flexShrink: 1,
  },
  keyboardArea: {
    flex: 1,
  },
  body: {
    flex: 1,
    overflow: 'hidden',
  },
  footer: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
    gap: space[1],
  },
});

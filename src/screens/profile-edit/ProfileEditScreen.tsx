import { usePreventRemove } from 'expo-router';
import { XIcon } from 'phosphor-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getImageUploadErrorText } from '@/api/upload';
import { Button, Press, SegmentedControl, Text } from '@/components/ui';
import type { Profile, ProfileTag } from '@/screens/mypage';
import { color, shadow, space } from '@/theme';

import { ActivityStatusField } from './ActivityStatusField';
import { confirmLeave } from './confirmLeave';
import { CountedTextArea } from './CountedTextArea';
import { FormField } from './FormField';
import { GRADE_SEGMENTS } from './grades';
import { pickProfilePhoto } from './pickPhoto';
import { ProfilePhotoField } from './ProfilePhotoField';
import { ProfilePhotoSheet } from './ProfilePhotoSheet';
import {
  toUpdateProfileRequest,
  type ProfileForm,
  type UpdateMyProfileRequest,
} from './profileRequest';
import { ReadOnlyField } from './ReadOnlyField';
import { RoleField } from './RoleField';
import { getProfileTone, MAX_DETAIL_ROLES, toRoleSelection, type RoleOptions } from './roles';
import { SkillField } from './SkillField';
import { MAX_SKILLS } from './skills';
import { useProfilePhoto } from './useProfilePhoto';

const MAX_BIO_LENGTH = 200; // API 최대 길이 (시안은 300)
// 세부 역할 상자를 보여줄 때 화면 아래와 띄울 간격
const REVEAL_MARGIN = space[6];

type ProfileEditScreenProps = {
  profile: Profile;
  roleOptions: RoleOptions; // 큰 역할별로 고를 수 있는 세부 역할
  skillOptions: ProfileTag[]; // 고를 수 있는 기술 스택
  // 직접 입력한 기술 스택을 서버에 만들고 받은 태그를 돌려줘요
  // relatedRoleCodes: 지금 고른 세부 역할 코드 (서버가 1개 이상을 요구해요)
  onCreateSkill: (name: string, relatedRoleCodes: string[]) => Promise<ProfileTag>;
  onClose: () => void;
  // 휴대폰 안의 사진을 압축해서 올리고 저장할 imageUrl을 돌려줘요. 저장하기를 눌렀을 때만 불러요
  onUploadPhoto: (localUri: string) => Promise<string>;
  // 저장 요청만 해요. 성공하면 화면이 알아서 닫혀요
  onSave: (request: UpdateMyProfileRequest) => Promise<void>;
};

// 웹에서는 Alert가 뜨지 않아서 브라우저 알림 창을 써요
function showAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

const alertSaveFailed = () => showAlert('저장하지 못했어요', '잠시 후 다시 시도해 주세요');

const alertNeedDetailRole = () =>
  showAlert('세부 역할을 먼저 골라 주세요', '직접 입력한 기술은 고른 세부 역할과 함께 등록돼요');

export function ProfileEditScreen({
  profile,
  roleOptions,
  skillOptions,
  onCreateSkill,
  onClose,
  onUploadPhoto,
  onSave,
}: ProfileEditScreenProps) {
  const insets = useSafeAreaInsets();

  const [grade, setGrade] = useState(profile.grade);
  const [activityStatus, setActivityStatus] = useState(profile.activityStatus);
  const [roleSelection, setRoleSelection] = useState(() => toRoleSelection(profile));
  const [skills, setSkills] = useState(() =>
    profile.tags.filter(({ type }) => type === 'SKILL').slice(0, MAX_SKILLS),
  );
  const [bio, setBio] = useState(profile.bio ?? '');

  const form: ProfileForm = {
    grade,
    activityStatus,
    roleSelection,
    skills,
    bio,
  };
  // 처음 값과 비교해서 바뀐 게 있을 때만 저장할 수 있어요
  const [initialForm] = useState(form);
  // 사진은 고를 때 미리보기만 하고, 저장하기를 누를 때 올려요
  const photo = useProfilePhoto(profile.profileImageUrl, onUploadPhoto);
  const isChanged = JSON.stringify(form) !== JSON.stringify(initialForm) || photo.changed;

  // 사진 편집 메뉴
  // 앨범은 메뉴를 연 채로 그 위에 바로 띄우고, 사진을 고르거나 그만두면 메뉴를 닫아요
  // iOS는 메뉴(Modal)가 사라지는 중에 사진 선택 화면을 띄우면 조용히 무시해서, 닫고 나서 열지 않아요
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const picking = useRef(false); // 사진 선택 화면이 뜨는 동안 다시 누르면 무시해요
  const pickFromAlbum = async () => {
    if (picking.current) return;
    picking.current = true;
    try {
      const localUri = await pickProfilePhoto();
      if (localUri) photo.select(localUri);
    } catch {
      showAlert('사진을 불러오지 못했어요', '잠시 후 다시 시도해 주세요');
    } finally {
      picking.current = false;
      setPhotoSheetOpen(false);
    }
  };

  const [saving, setSaving] = useState(false);
  // 화면이 다시 그려지기 전에 연달아 눌러도 막을 수 있게 ref로도 들고 있어요
  const savingRef = useRef(false);

  // 바뀐 게 있으면 X, 안드로이드 뒤로 가기, 쓸어서 닫기 모두 확인 창을 먼저 띄워요
  // 저장 중에는 나가지 못하게 막아요. 먼저 닫힌 뒤 저장이 끝나면 이전 화면까지 닫히기 때문이에요
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(saving || (isChanged && !leaving), ({ repeat }) => {
    if (savingRef.current) return;
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    });
  });

  const handleSave = async () => {
    // 저장 중에 또 누르면 무시해요
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);

    // 1. 새로 고른 사진이 있으면 먼저 올려요. 올리기에 실패하면 저장하지 않아요
    let profileImageUrl: string | null;
    try {
      profileImageUrl = await photo.resolveUrl();
    } catch (error) {
      savingRef.current = false;
      setSaving(false);
      const { title, message } = getImageUploadErrorText(error);
      showAlert(title, message);
      return;
    }

    // 2. 올린 사진 주소(imageUrl)로 저장해요
    try {
      await onSave(toUpdateProfileRequest(profile, form, profileImageUrl));
    } catch {
      // 실패하면 확인 창 보호는 그대로 두고 다시 누를 수 있게 해요
      savingRef.current = false;
      setSaving(false);
      alertSaveFailed();
      return;
    }

    // 저장에 성공했을 때만 확인 창 없이 나가요
    savingRef.current = false;
    setSaving(false);
    setLeaving(true);
    disablePrevention();
    onClose();
  };

  const { height: windowHeight } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const bottomBarHeight = useRef(0);

  // 새로 열린 세부 역할 상자가 화면 아래(저장 버튼 위)로 넘치면 그만큼만 살짝 스크롤해요
  const revealBottom = (bottomInWindow: number) => {
    const visibleBottom = windowHeight - bottomBarHeight.current - REVEAL_MARGIN;
    const overflow = bottomInWindow - visibleBottom;
    if (overflow <= 0) return;
    scrollRef.current?.scrollTo({ y: scrollY.current + overflow, animated: true });
  };

  // 자기소개는 맨 아래라서 키보드가 다 올라오면 끝까지 내려서 보여줘요
  const bioFocused = useRef(false);
  const scrollToBottom = () => scrollRef.current?.scrollToEnd({ animated: true });

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (bioFocused.current) scrollToBottom();
    });
    // 화면이 닫히면 리스너도 정리
    return () => subscription.remove();
  }, []);

  const handleBioFocus = () => {
    bioFocused.current = true;
    // 다른 칸에서 넘어와 키보드가 이미 떠 있으면 이벤트가 다시 오지 않을 수 있어서 바로 내려요
    if (Keyboard.isVisible()) scrollToBottom();
  };

  const handleBioBlur = () => {
    bioFocused.current = false;
  };

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onClose}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="닫기"
          accessibilityState={{ disabled: saving }}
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
            프로필 편집
          </Text>

          <ProfilePhotoField
            imageUrl={photo.preview}
            // 사진이 없으면 역할 색으로 보여요. 아래에서 역할을 바꾸면 색도 바로 바뀌어요
            tone={getProfileTone(roleSelection)}
            onPressEdit={() => setPhotoSheetOpen(true)}
          />

          {/* 이름과 학과는 프로필을 만들 때 정하면 바꿀 수 없어요 */}
          <FormField label="이름">
            <ReadOnlyField value={profile.nickname} label="이름" />
          </FormField>

          <FormField label="학과">
            <ReadOnlyField value={profile.departmentName} label="학과" />
            <SegmentedControl
              segments={GRADE_SEGMENTS}
              value={String(grade)}
              onChange={(key) => setGrade(Number(key))}
            />
          </FormField>

          <FormField label="활동 상태">
            <ActivityStatusField value={activityStatus} onChange={setActivityStatus} />
          </FormField>

          <FormField label="내 역할" hint={`세부 역할 최대 ${MAX_DETAIL_ROLES}개 선택 가능`}>
            <RoleField
              options={roleOptions}
              value={roleSelection}
              onChange={setRoleSelection}
              onReveal={revealBottom}
            />
          </FormField>

          <FormField label="기술 스택" hint={`${skills.length}/${MAX_SKILLS}개 선택`}>
            <SkillField
              options={skillOptions}
              value={skills}
              onChange={setSkills}
              onCreate={async (skillName) => {
                // 서버가 연결할 세부 역할을 1개 이상 요구해요
                if (roleSelection.roles.length === 0) {
                  alertNeedDetailRole();
                  return null;
                }
                return onCreateSkill(skillName, roleSelection.roles);
              }}
            />
          </FormField>

          <FormField label="자기소개">
            <CountedTextArea
              value={bio}
              onChangeText={setBio}
              maxLength={MAX_BIO_LENGTH}
              label="자기소개"
              placeholder="어떤 일을 좋아하고 어떤 팀원을 찾는지 적어 주세요"
              onFocus={handleBioFocus}
              onBlur={handleBioBlur}
            />
          </FormField>
        </ScrollView>
      </KeyboardAvoidingView>

      <View
        style={[S.bottomBar, { paddingBottom: Math.max(insets.bottom, space[3]) }]}
        onLayout={(e) => {
          bottomBarHeight.current = e.nativeEvent.layout.height;
        }}
      >
        <Button
          label="저장하기"
          disabled={!isChanged}
          loading={saving}
          onPress={handleSave}
          // 파란 그림자는 버튼이 파란색일 때만 (꺼진 회색 버튼에는 없음)
          style={isChanged && S.saveButton}
        />
      </View>

      <ProfilePhotoSheet
        visible={photoSheetOpen}
        onClose={() => setPhotoSheetOpen(false)}
        onPressAlbum={() => void pickFromAlbum()}
        // 지금 보이는 사진이 있을 때만 보여요. 저장하면 사진 주소를 null로 보내요
        onPressDefault={
          photo.preview
            ? () => {
                photo.selectDefault();
                setPhotoSheetOpen(false);
              }
            : undefined
        }
      />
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
  saveButton: {
    ...shadow.brand,
  },
});

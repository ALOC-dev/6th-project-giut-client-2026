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

import type { CreatePortfolioItemRequest } from '@/api/portfolio';
import type { ProfileTag } from '@/api/profile';
import { getImageUploadErrorText } from '@/api/upload';
import { Button, Press, Text } from '@/components/ui';
// profile-edit 묶음(index)은 제스처 라이브러리까지 불러와서 파일을 바로 불러와요
import { confirmLeave } from '@/screens/profile-edit/confirmLeave';
import { CountedTextArea } from '@/screens/profile-edit/CountedTextArea';
import { FormField } from '@/screens/profile-edit/FormField';
import { RoleField } from '@/screens/profile-edit/RoleField';
import { MAX_DETAIL_ROLES, type RoleOptions } from '@/screens/profile-edit/roles';
import { SkillField } from '@/screens/profile-edit/SkillField';
import { color, shadow, space } from '@/theme';

import { confirmDelete } from './confirmDelete';
import { CountedTextInput } from './CountedTextInput';
import { DatePickerSheet } from './DatePickerSheet';
import { LinksField } from './LinksField';
import { ParticipationField } from './ParticipationField';
import { PeriodField } from './PeriodField';
import { resolvePhotoUrls } from './photoUpload';
import { pickPortfolioPhotos } from './pickPortfolioPhotos';
import {
  addLinkField,
  addPhotos,
  canSubmitPortfolio,
  changeEndDate,
  changeStartDate,
  changeTeamSize,
  createEmptyPortfolioForm,
  hasPortfolioInput,
  isPortfolioFormChanged,
  MAX_DESCRIPTION_LENGTH,
  MAX_LINKS,
  MAX_PHOTOS,
  MAX_PORTFOLIO_SKILLS,
  MAX_TITLE_LENGTH,
  removeLinkField,
  toCreatePortfolioItemRequest,
  toggleOngoing,
  type PortfolioForm,
} from './portfolioForm';
import { PortfolioPhotoField } from './PortfolioPhotoField';

// 새로 열린 세부 역할 상자 아래에 남길 여백
const REVEAL_MARGIN = space[6];

const DESCRIPTION_PLACEHOLDER =
  '- 어떤 문제를 풀려고 했는지 적어 주세요.\n- 내가 맡은 일과 결과(수상, 사용자 수 등)를 적으면 좋아요.';

// 추가와 수정에서 다른 안내 문구
const TEXT = {
  create: {
    leave: {
      title: '포트폴리오 작성을 그만둘까요?',
      message: '입력한 내용은 저장되지 않아요',
      cancel: '계속 작성',
    },
    submitError: '등록하지 못했어요',
  },
  modify: {
    leave: {
      title: '포트폴리오 수정을 그만둘까요?',
      message: '수정한 내용은 저장되지 않아요',
      cancel: '계속 수정',
    },
    submitError: '수정하지 못했어요',
  },
};

const alertNeedDetailRole = () =>
  Alert.alert('세부 역할을 먼저 골라 주세요', '직접 입력한 기술은 고른 세부 역할과 함께 등록돼요');

type PortfolioFormScreenProps = {
  title: string; // 예: 새 포트폴리오 추가, 포트폴리오 수정
  submitLabel: string; // 예: 등록 완료, 수정 완료
  // 수정할 때 채워 둘 기존 값. 있으면 수정 화면이 돼요 (처음 그려질 때의 값만 써요)
  initialForm?: PortfolioForm;
  roleOptions: RoleOptions; // 큰 역할별로 고를 수 있는 세부 역할
  skillOptions: ProfileTag[]; // 고를 수 있는 기술 스택
  // 직접 입력한 기술 스택을 서버에 만들고 받은 태그를 돌려줘요
  // relatedRoleCodes: 지금 고른 세부 역할 코드 (서버가 1개 이상을 요구해요)
  onCreateSkill: (name: string, relatedRoleCodes: string[]) => Promise<ProfileTag>;
  onClose: () => void; // 닫기(X). 입력한 게 있으면 화면이 나가기 확인 창을 먼저 띄워요
  // 사진 한 장을 압축해서 올리고 받은 주소를 돌려줘요
  onUploadPhoto: (localUri: string) => Promise<string>;
  // 등록(수정) 요청만 해요. 성공하면 onDone으로 화면을 닫아요
  // 수정은 전체를 바꾸는 요청이라 추가와 같은 모양으로 보내요
  onSubmit: (request: CreatePortfolioItemRequest) => Promise<void>;
  onDone: () => void;
  // 수정 화면에서만: 삭제 요청만 해요. 성공하면 onDeleted로 화면을 닫아요
  // 있으면 화면 맨 아래에 삭제 버튼이 보여요
  onDelete?: () => Promise<void>;
  onDeleted?: () => void;
};

// 포트폴리오 추가, 수정 화면. 입력은 화면 안에서만 바뀌고, 아래 버튼을 눌러야 보내요
export function PortfolioFormScreen({
  title,
  submitLabel,
  initialForm,
  roleOptions,
  skillOptions,
  onCreateSkill,
  onClose,
  onUploadPhoto,
  onSubmit,
  onDone,
  onDelete,
  onDeleted,
}: PortfolioFormScreenProps) {
  const insets = useSafeAreaInsets();
  // 처음 값은 고정해요. 수정 중에 목록을 새로 받아도 입력이 덮이지 않아요
  const [initial] = useState(() => initialForm ?? null);
  const text = initial ? TEXT.modify : TEXT.create;
  const [form, setForm] = useState(() => initial ?? createEmptyPortfolioForm());
  const update = (change: Partial<PortfolioForm>) =>
    setForm((current) => ({ ...current, ...change }));
  // 추가: 입력한 게 있는지, 수정: 처음 값에서 바뀐 게 있는지
  const changed = initial ? isPortfolioFormChanged(initial, form) : hasPortfolioInput(form);
  // 수정은 바꾼 게 있을 때만 보낼 수 있어요
  const canSubmit = canSubmitPortfolio(form) && changed;

  // 앨범을 여는 중에 또 누르면 앨범이 두 번 열리지 않게 막아요
  const picking = useRef(false);
  const handleAddPhotos = async () => {
    if (picking.current) return;
    picking.current = true;
    try {
      const picked = await pickPortfolioPhotos(MAX_PHOTOS - form.photos.length);
      if (picked.length > 0) {
        setForm((current) => ({ ...current, photos: addPhotos(current.photos, picked) }));
      }
    } catch {
      Alert.alert('사진을 불러오지 못했어요', '잠시 후 다시 시도해 주세요');
    } finally {
      picking.current = false;
    }
  };

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // 보내는 중(등록, 수정, 삭제)에는 다른 버튼과 나가기를 막아요
  const busy = submitting || deleting;
  // 화면이 다시 그려지기 전에 연달아 눌러도 막을 수 있게 ref로도 들고 있어요
  const busyRef = useRef(false);
  // 이미 올린 사진 (휴대폰 안의 경로 → 받은 주소). 등록만 실패했을 때 다시 올리지 않으려고 기억해요
  // 수정할 때 원래 있던 사진은 이미 서버 주소라 올리지 않아요
  const uploaded = useRef(new Map<string, string>());

  // 입력한(수정은 바꾼) 게 있으면 X, 안드로이드 뒤로 가기 모두 확인 창을 먼저 띄워요
  // 등록 중에는 나가지 못하게 막아요. 먼저 닫힌 뒤 등록이 끝나면 이전 화면까지 닫히기 때문이에요
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(busy || (changed && !leaving), ({ repeat }) => {
    if (busyRef.current) return;
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    }, text.leave);
  });

  const handleSubmit = async () => {
    if (!canSubmit || busyRef.current) return;
    busyRef.current = true;
    setSubmitting(true);

    // 1. 고른 사진을 올려요. 하나라도 실패하면 등록하지 않아요
    let imageUrls: string[];
    try {
      imageUrls = await resolvePhotoUrls(form.photos, uploaded.current, onUploadPhoto);
    } catch (error) {
      busyRef.current = false;
      setSubmitting(false);
      const { title: alertTitle, message } = getImageUploadErrorText(error);
      Alert.alert(alertTitle, message);
      return;
    }

    // 2. 올린 사진 주소로 등록해요
    try {
      await onSubmit(toCreatePortfolioItemRequest(form, imageUrls));
    } catch {
      // 실패하면 확인 창 보호는 그대로 두고 다시 누를 수 있게 해요
      busyRef.current = false;
      setSubmitting(false);
      Alert.alert(text.submitError, '잠시 후 다시 시도해 주세요');
      return;
    }

    // 등록에 성공했을 때만 확인 창 없이 나가요
    busyRef.current = false;
    setSubmitting(false);
    setLeaving(true);
    disablePrevention();
    onDone();
  };

  const runDelete = async () => {
    if (!onDelete || busyRef.current) return;
    busyRef.current = true;
    setDeleting(true);
    try {
      await onDelete();
    } catch {
      busyRef.current = false;
      setDeleting(false);
      Alert.alert('삭제하지 못했어요', '잠시 후 다시 시도해 주세요');
      return;
    }
    // 화면이 닫힐 때까지 모든 버튼을 누를 수 없는 채로 두고(busyRef, deleting 유지), 확인 창 없이 나가요
    // 이동이 늦어져도 지운 포트폴리오를 다시 수정하거나 삭제할 수 없어요
    setLeaving(true);
    disablePrevention();
    onDeleted?.();
  };

  const handleDelete = () => {
    if (busyRef.current) return;
    confirmDelete(() => void runDelete());
  };

  // 지금 열린 날짜 고르기 (시작일 / 종료일)
  const [datePicking, setDatePicking] = useState<'start' | 'end' | null>(null);

  const { height: windowHeight } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const bottomBarHeight = useRef(0);

  // 새로 열린 세부 역할 상자가 화면 아래(등록 버튼 위)로 넘치면 그만큼만 살짝 스크롤해요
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
            {title}
          </Text>

          <PortfolioPhotoField
            photos={form.photos}
            onPressAdd={() => void handleAddPhotos()}
            onRemove={(index) =>
              setForm((current) => ({
                ...current,
                photos: current.photos.filter((_, photoIndex) => photoIndex !== index),
              }))
            }
          />

          <FormField label="프로젝트명">
            <CountedTextInput
              value={form.title}
              onChangeText={(value) => update({ title: value })}
              maxLength={MAX_TITLE_LENGTH}
              label="프로젝트명"
              placeholder="프로젝트 이름을 입력해 주세요"
            />
          </FormField>

          <PeriodField
            startDate={form.startDate}
            endDate={form.endDate}
            ongoing={form.ongoing}
            onPressStart={() => setDatePicking('start')}
            onPressEnd={() => setDatePicking('end')}
            onToggleOngoing={() => setForm(toggleOngoing)}
          />

          <ParticipationField
            participation={form.participation}
            teamSize={form.teamSize}
            onChangeParticipation={(participation) => update({ participation })}
            onChangeTeamSize={(delta) =>
              setForm((current) => ({
                ...current,
                teamSize: changeTeamSize(current.teamSize, delta),
              }))
            }
          />

          <FormField label="담당 역할" hint={`세부 역할 최대 ${MAX_DETAIL_ROLES}개 선택 가능`}>
            <RoleField
              options={roleOptions}
              value={form.roleSelection}
              onChange={(roleSelection) => update({ roleSelection })}
              onReveal={revealBottom}
            />
          </FormField>

          <FormField
            label="사용 기술"
            hint={`${form.skills.length}/${MAX_PORTFOLIO_SKILLS}개 선택`}
          >
            <SkillField
              options={skillOptions}
              value={form.skills}
              onChange={(skills) => update({ skills })}
              max={MAX_PORTFOLIO_SKILLS}
              onCreate={async (skillName) => {
                // 서버가 연결할 세부 역할을 1개 이상 요구해요
                if (form.roleSelection.roles.length === 0) {
                  alertNeedDetailRole();
                  return null;
                }
                return onCreateSkill(skillName, form.roleSelection.roles);
              }}
            />
          </FormField>

          {/* 위는 프로젝트 정보, 아래는 설명과 링크로 나눠요 (시안의 굵은 회색 줄) */}
          <View style={S.sectionDivider} />

          <FormField label="프로젝트 설명">
            <CountedTextArea
              value={form.description}
              onChangeText={(description) => update({ description })}
              maxLength={MAX_DESCRIPTION_LENGTH}
              label="프로젝트 설명"
              placeholder={DESCRIPTION_PLACEHOLDER}
            />
          </FormField>

          <FormField label="링크" hint={`선택사항 · 최대 ${MAX_LINKS}개`}>
            <LinksField
              links={form.links}
              onChange={(index, value) =>
                setForm((current) => ({
                  ...current,
                  links: current.links.map((link, linkIndex) =>
                    linkIndex === index ? value : link,
                  ),
                }))
              }
              onRemove={(index) =>
                setForm((current) => ({ ...current, links: removeLinkField(current.links, index) }))
              }
              onAdd={() =>
                setForm((current) => ({ ...current, links: addLinkField(current.links) }))
              }
            />
          </FormField>

          {onDelete && (
            <Press
              onPress={handleDelete}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="포트폴리오 삭제"
              accessibilityState={{ disabled: busy, busy: deleting }}
              style={S.deleteButton}
            >
              <Text variant="label" color="danger">
                {deleting ? '삭제하는 중' : '포트폴리오 삭제'}
              </Text>
            </Press>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View
        style={[S.bottomBar, { paddingBottom: Math.max(insets.bottom, space[3]) }]}
        onLayout={(e) => {
          bottomBarHeight.current = e.nativeEvent.layout.height;
        }}
      >
        <Button
          label={submitLabel}
          disabled={!canSubmit || deleting}
          loading={submitting}
          onPress={() => void handleSubmit()}
          // 파란 그림자는 버튼이 파란색일 때만 (꺼진 회색 버튼에는 없음)
          style={canSubmit && S.submitButton}
        />
      </View>

      <DatePickerSheet
        visible={datePicking !== null}
        title={datePicking === 'end' ? '종료일 선택' : '시작일 선택'}
        value={datePicking === 'end' ? form.endDate : form.startDate}
        minDate={datePicking === 'end' ? form.startDate : null}
        onSelect={(date) =>
          setForm((current) =>
            datePicking === 'end' ? changeEndDate(current, date) : changeStartDate(current, date),
          )
        }
        onClose={() => setDatePicking(null)}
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
  // 화면 끝까지 닿는 굵은 줄 (내용의 좌우 여백만큼 밖으로 늘려요)
  sectionDivider: {
    height: space[2],
    marginHorizontal: -space[5],
    backgroundColor: color.surfaceSunken,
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
  submitButton: {
    ...shadow.brand,
  },
});

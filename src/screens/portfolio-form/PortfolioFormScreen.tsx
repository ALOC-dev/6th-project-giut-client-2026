import { XIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Press, Text } from '@/components/ui';
// profile-edit 묶음(index)은 제스처 라이브러리까지 불러와서 파일을 바로 불러와요
import { FormField } from '@/screens/profile-edit/FormField';
import { color, shadow, space } from '@/theme';

import { CountedTextInput } from './CountedTextInput';
import { DatePickerSheet } from './DatePickerSheet';
import { ParticipationField } from './ParticipationField';
import { PeriodField } from './PeriodField';
import { pickPortfolioPhotos } from './pickPortfolioPhotos';
import {
  addPhotos,
  canSubmitPortfolio,
  changeEndDate,
  changeStartDate,
  changeTeamSize,
  createEmptyPortfolioForm,
  MAX_PHOTOS,
  MAX_TITLE_LENGTH,
  toggleOngoing,
  type PortfolioForm,
} from './portfolioForm';
import { PortfolioPhotoField } from './PortfolioPhotoField';

type PortfolioFormScreenProps = {
  title: string; // 예: 새 포트폴리오 추가
  submitLabel: string; // 예: 등록 완료
  onClose: () => void;
  onSubmit?: (form: PortfolioForm) => void; // TODO: 등록 단계에서 연결
};

// 포트폴리오 추가(나중에 수정) 화면. 입력은 화면 안에서만 바뀌고, 아래 버튼을 눌러야 보내요
export function PortfolioFormScreen({
  title,
  submitLabel,
  onClose,
  onSubmit,
}: PortfolioFormScreenProps) {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState(createEmptyPortfolioForm);
  const update = (change: Partial<PortfolioForm>) =>
    setForm((current) => ({ ...current, ...change }));
  const canSubmit = canSubmitPortfolio(form);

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

  // 지금 열린 날짜 고르기 (시작일 / 종료일)
  const [datePicking, setDatePicking] = useState<'start' | 'end' | null>(null);

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={S.closeButton}
        >
          <XIcon size={24} color={color.ink} />
        </Press>
      </View>

      {/* iOS는 키보드 높이만큼 아래를 비워요. 안드로이드는 화면이 알아서 줄어들어요 */}
      <KeyboardAvoidingView style={S.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={S.content} keyboardShouldPersistTaps="handled">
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
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[S.bottomBar, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
        <Button
          label={submitLabel}
          disabled={!canSubmit}
          onPress={() => onSubmit?.(form)}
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
  bottomBar: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
    backgroundColor: color.surface,
  },
  submitButton: {
    ...shadow.brand,
  },
});

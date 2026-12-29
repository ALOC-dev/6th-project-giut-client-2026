import { usePreventRemove } from 'expo-router';
import { ImageIcon, PlusIcon, StarIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { Alert, Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RepresentativeSaveError } from '@/api/portfolio';
import type { PortfolioItem } from '@/api/profile';
import { DetailHeader } from '@/components/header/DetailHeader';
import { CheckIcon } from '@/components/icons';
import { Button, Press, Text, Toast, useToast } from '@/components/ui';
import { color, space } from '@/theme';
// profile-edit 묶음(index)은 제스처 라이브러리까지 불러와서 파일을 바로 불러와요
import { confirmLeave } from '@/screens/profile-edit/confirmLeave';
import { formatMonthPeriod } from '@/utils/date';

import { CHECK_BUTTON_WIDTH, S, STAR_BUTTON_SIZE, STAR_ICON } from './PortfolioEditScreen.styles';
import {
  createShowcaseDraft,
  isShowcaseChanged,
  keepExistingItems,
  MAX_SHOWCASE,
  setShowcaseRepresentative,
  toggleShowcase,
  type ShowcaseDraft,
} from './showcaseDraft';

type PortfolioEditScreenProps = {
  items: PortfolioItem[]; // 내 포트폴리오 전체 (숨긴 항목 포함, 서버가 준 최신 등록순)
  onPressAdd?: () => void; // 없으면 "준비 중" 안내
  onPressItem?: (item: PortfolioItem) => void; // 항목 수정. 없으면 "준비 중" 안내
  // 저장 요청만 해요. 성공하면 onDone으로 화면을 닫아요
  // 공개 목록은 저장됐는데 대표만 실패하면 RepresentativeSaveError를 던져요
  onSave: (draft: ShowcaseDraft) => Promise<void>;
  onDone: () => void;
};

// 포트폴리오 편집. 공개 프로필에 보일 포트폴리오(최대 6개)와 대표 포트폴리오를 정해요
// 체크와 별은 화면 안에서만 바뀌고, 저장하기를 눌러야 서버에 보내요
export function PortfolioEditScreen({
  items: latestItems,
  onPressAdd,
  onPressItem,
  onSave,
  onDone,
}: PortfolioEditScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  // 화면이 열릴 때의 목록으로 편집해요. 편집 중에 뒤에서 목록을 새로 받아도
  // 보이는 목록과 처음 상태(바뀐 게 있는지 비교하는 기준)가 어긋나지 않게 고정해요
  const [itemsAtOpen] = useState(latestItems);
  const [initialAtOpen] = useState(() => createShowcaseDraft(itemsAtOpen));
  const [draftState, setDraft] = useState(initialAtOpen);

  // 다만 여기서 수정하거나 삭제한 항목은 바로 반영해요
  // 수정: 제목과 사진은 새 목록의 값으로 보여줘요
  // 삭제: 목록과 처음 상태, 편집 중인 상태에서 모두 빼요 (저장할 때 없는 항목을 보내지 않게)
  const latestById = new Map(latestItems.map((item) => [item.id, item]));
  const items = itemsAtOpen.flatMap((item) => latestById.get(item.id) ?? []);
  const existingIds = new Set(latestById.keys());
  const initial = keepExistingItems(initialAtOpen, existingIds);
  const draft = keepExistingItems(draftState, existingIds);
  const changed = isShowcaseChanged(initial, draft);

  const byId = new Map(items.map((item) => [item.id, item]));
  const showcased = draft.showcaseIds
    .map((id) => byId.get(id))
    .filter((item): item is PortfolioItem => item !== undefined);
  const archived = items.filter((item) => !draft.showcaseIds.includes(item.id));

  const [saving, setSaving] = useState(false);
  // 화면이 다시 그려지기 전에 연달아 눌러도 막을 수 있게 ref로도 들고 있어요
  const savingRef = useRef(false);

  // 바뀐 게 있으면 뒤로 가기, 쓸어서 닫기 모두 확인 창을 먼저 띄워요
  // 저장 중에는 나가지 못하게 막아요. 먼저 닫힌 뒤 저장이 끝나면 이전 화면까지 닫히기 때문이에요
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(saving || (changed && !leaving), ({ repeat }) => {
    if (savingRef.current) return;
    confirmLeave(() => {
      setLeaving(true);
      repeat();
    });
  });

  const handleSave = async () => {
    if (!changed || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);

    try {
      await onSave(draft);
    } catch (error) {
      // 실패하면 확인 창 보호는 그대로 두고 다시 누를 수 있게 해요
      savingRef.current = false;
      setSaving(false);
      if (error instanceof RepresentativeSaveError) {
        Alert.alert(
          '대표 포트폴리오를 바꾸지 못했어요',
          '프로필에 보이는 포트폴리오는 저장됐어요. 잠시 후 다시 시도해 주세요',
        );
      } else {
        Alert.alert('저장하지 못했어요', '잠시 후 다시 시도해 주세요');
      }
      return;
    }

    // 저장에 성공했을 때만 확인 창 없이 나가요
    savingRef.current = false;
    setSaving(false);
    setLeaving(true);
    disablePrevention();
    onDone();
  };

  const handleToggle = (item: PortfolioItem) => {
    const next = toggleShowcase(draft, item.id);
    if (next === 'full') {
      toast.show(`프로필에는 ${MAX_SHOWCASE}개까지 보여줄 수 있어요`);
      return;
    }
    setDraft(next);
  };

  const handlePressAdd = onPressAdd ?? (() => toast.show('준비 중이에요'));
  const handlePressItem = onPressItem ?? (() => toast.show('준비 중이에요'));

  return (
    <View style={S.screen}>
      <DetailHeader title="포트폴리오 편집" background="surface" />

      <ScrollView contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>
        <View style={S.top}>
          <ShowcaseSummary count={draft.showcaseIds.length} />

          <Press onPress={handlePressAdd} accessibilityRole="button" style={S.addButton}>
            <PlusIcon size={16} color={color.brand} weight="bold" />
            <Text variant="bodyStrong" color="brand">
              새 포트폴리오 추가
            </Text>
          </Press>
        </View>

        <View style={S.section}>
          <Text variant="caption" color="textMuted" style={S.sectionTitle}>
            노출 중 {showcased.length}
          </Text>
          {items.length === 0 && (
            <Text color="textMuted" style={S.empty}>
              아직 포트폴리오가 없어요.{'\n'}포트폴리오를 먼저 추가해 보세요
            </Text>
          )}
          {showcased.map((item, index) => (
            <PortfolioEditRow
              key={item.id}
              item={item}
              checked
              representative={draft.representativeId === item.id}
              divided={index > 0}
              onToggle={() => handleToggle(item)}
              onPressStar={() => setDraft(setShowcaseRepresentative(draft, item.id))}
              onPress={() => handlePressItem(item)}
            />
          ))}
        </View>

        <View style={S.sectionGap} />

        <View style={S.section}>
          <Text variant="caption" color="textMuted" style={S.sectionTitle}>
            보관함 {archived.length}
          </Text>
          {archived.map((item, index) => (
            <PortfolioEditRow
              key={item.id}
              item={item}
              checked={false}
              representative={false}
              divided={index > 0}
              onToggle={() => handleToggle(item)}
              onPress={() => handlePressItem(item)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={[S.footer, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
        <Button
          label="저장하기"
          disabled={!changed}
          loading={saving}
          onPress={() => void handleSave()}
        />
      </View>

      <Toast {...toast.props} />
    </View>
  );
}

// 상단 카드: 몇 개를 보여주고 있는지 (n / 6)와 안내
function ShowcaseSummary({ count }: { count: number }) {
  return (
    <View style={S.summary}>
      <View style={S.summaryHeader}>
        <Text variant="label">프로필에 보이는 포트폴리오</Text>
        <Text
          variant="label"
          color="textFaint"
          accessibilityLabel={`${MAX_SHOWCASE}개 중 ${count}개 선택`}
        >
          <Text variant="label" color="brand">
            {count}
          </Text>{' '}
          / {MAX_SHOWCASE}
        </Text>
      </View>
      <View style={S.segments}>
        {Array.from({ length: MAX_SHOWCASE }, (_, index) => (
          <View key={index} style={[S.segment, index < count && S.segmentFilled]} />
        ))}
      </View>
      <Text variant="caption" color="textMuted">
        체크한 항목만 프로필에 보이고, 나머지는 보관함에 저장돼요.{'\n'}★을 눌러 대표 프로젝트를
        바꿀 수 있어요.
      </Text>
    </View>
  );
}

type PortfolioEditRowProps = {
  item: PortfolioItem;
  checked: boolean;
  representative: boolean;
  divided: boolean;
  onToggle: () => void;
  onPressStar?: () => void; // 없으면 별을 숨겨요 (보관함)
  onPress: () => void;
};

function PortfolioEditRow({
  item,
  checked,
  representative,
  divided,
  onToggle,
  onPressStar,
  onPress,
}: PortfolioEditRowProps) {
  const meta = getMeta(item);

  return (
    <View style={[S.row, divided && S.rowDivider]}>
      <Press
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={`${item.title}, 프로필에 보이기`}
        scaleOnPress={false}
        // 보이는 폭은 24라서, 모양은 그대로 두고 누르는 영역만 44로 넓혀요
        touchSize={CHECK_BUTTON_WIDTH}
        style={S.checkButton}
      >
        <View style={[S.checkbox, checked && S.checkboxChecked]}>
          {checked && <CheckIcon size={12} />}
        </View>
      </Press>

      <Press
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[item.title, meta].filter(Boolean).join(', ')}
        scaleOnPress={false}
        style={[S.rowBody, !checked && S.archived]}
      >
        <View style={S.thumbnail}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              accessible={false}
              resizeMode="cover"
              style={S.image}
            />
          ) : (
            <ImageIcon size={20} color={color.textFaint} />
          )}
        </View>
        <View style={S.rowTexts}>
          <Text variant="label" numberOfLines={1}>
            {item.title}
          </Text>
          {meta ? (
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
        </View>
      </Press>

      {onPressStar && (
        <Press
          onPress={onPressStar}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${representative ? '대표 포트폴리오' : '대표로 지정'}`}
          accessibilityState={{ selected: representative }}
          // 보이는 크기는 36이라서, 모양은 그대로 두고 누르는 영역만 44로 넓혀요
          touchSize={STAR_BUTTON_SIZE}
          style={S.starButton}
        >
          <StarIcon
            size={STAR_ICON}
            color={representative ? color.brand : color.textDisabled}
            weight={representative ? 'fill' : 'regular'}
          />
        </Press>
      )}
    </View>
  );
}

// '2025.05 – 2025.07 · 프론트엔드'
function getMeta(item: PortfolioItem) {
  const period = formatMonthPeriod(item.projectStartDate, item.projectEndDate);
  const roles = item.roles.map(({ name }) => name).join(', ');
  return [period, roles].filter(Boolean).join(' · ');
}

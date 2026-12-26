import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedFilterIcon, CheckIcon, PersonSilhouetteIcon, TeamIcon } from '@/components/icons';
import { BottomSheet, Button, RangeCalendar, Text, Toast, useToast } from '@/components/ui';
import { color, radius, space } from '@/theme';

import {
  CATEGORY_LABEL,
  CATEGORY_OPTIONS,
  type Category,
  type ContestFilter,
  type ParticipationFilter,
} from './contest';

const PARTICIPATION_OPTIONS: {
  value: ParticipationFilter | null;
  label: string;
}[] = [
  { value: null, label: '전체' },
  { value: 'TEAM', label: '팀' },
  { value: 'INDIVIDUAL', label: '개인' },
];

export type ContestFilterButtonProps = {
  count: number;
  onPress: () => void;
};

export function ContestFilterButton({ count, onPress }: ContestFilterButtonProps) {
  const [animationKey, setAnimationKey] = useState(0);
  const tone = count > 0 ? color.brand : color.ink;

  return (
    <Pressable
      onPress={() => {
        setAnimationKey((current) => current + 1);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `필터, 조건 ${count}개` : '필터'}
      style={styles.filterButton}
    >
      <Text variant="bodyStrong" color={count > 0 ? 'brand' : 'ink'}>
        필터
      </Text>
      {count > 0 && (
        <View style={styles.badge}>
          <Text variant="micro" color="surface">
            {count}
          </Text>
        </View>
      )}
      <AnimatedFilterIcon color={tone} animationKey={animationKey} />
    </Pressable>
  );
}

export type ContestFilterSheetProps = {
  open: boolean;
  value: ContestFilter;
  onClose: () => void;
  onApply: (next: ContestFilter) => void;
};

export function ContestFilterSheet({ open, value, onClose, onApply }: ContestFilterSheetProps) {
  const [draft, setDraft] = useState(value);
  const toast = useToast();

  const toggleCategory = (category: Category) =>
    setDraft((current) => ({
      ...current,
      category: current.category === category ? null : category,
    }));

  const selectParticipationType = (participationType: ParticipationFilter | null) =>
    setDraft((current) => ({ ...current, participationType }));

  const close = () => {
    setDraft(value);
    onClose();
  };

  const reset = () => {
    setDraft((current) => ({
      ...current,
      participationType: null,
      category: null,
      from: null,
      to: null,
    }));
    toast.show('필터가 초기화되었어요.');
  };

  const apply = () => {
    const next = {
      ...draft,
      activityType: value.activityType,
      to: draft.from && !draft.to ? draft.from : draft.to,
    };
    setDraft(next);
    onApply(next);
    onClose();
  };

  return (
    <BottomSheet
      visible={open}
      onClose={close}
      accessibilityLabel="공모전 필터"
      sheetStyle={styles.sheet}
      contentStyle={styles.content}
      headerAction={
        <Pressable onPress={reset} accessibilityRole="button" style={styles.resetButton}>
          <Text variant="caption" color="textMuted">
            전체 초기화
          </Text>
        </Pressable>
      }
      footer={<Button label="적용하기" onPress={apply} style={styles.applyButton} />}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
        <View style={styles.participationSection}>
          <Text variant="titleLg">참가 방식</Text>
          <View style={styles.sectionDivider} />
          <View style={styles.participationOptions} accessibilityRole="radiogroup">
            {PARTICIPATION_OPTIONS.map((option) => {
              const isSelected = draft.participationType === option.value;
              const iconColor = isSelected ? color.brand : color.ink;

              return (
                <Pressable
                  key={option.label}
                  onPress={() => selectParticipationType(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.participationOption,
                    isSelected && styles.participationOptionSelected,
                  ]}
                >
                  {option.value === 'TEAM' && <TeamIcon size={14} color={iconColor} />}
                  {option.value === 'INDIVIDUAL' && (
                    <PersonSilhouetteIcon
                      color={iconColor}
                      style={styles.participationPersonIcon}
                    />
                  )}
                  <Text variant="bodyStrong" color={isSelected ? 'brand' : 'ink'}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text variant="titleLg">분야</Text>
          <View style={styles.sectionDivider} />
        </View>
        <View style={styles.categoryList} accessibilityRole="radiogroup">
          {CATEGORY_OPTIONS.map((category) => {
            const isSelected = draft.category === category;
            return (
              <Pressable
                key={category}
                onPress={() => toggleCategory(category)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                style={styles.categoryRow}
              >
                <Text variant="label" color={isSelected ? 'brand' : 'textSecondary'}>
                  {CATEGORY_LABEL[category]}
                </Text>
                <View style={[styles.selection, isSelected && styles.selectionSelected]}>
                  {isSelected && <CheckIcon />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.sectionHeader, styles.timeSectionHeader]}>
          <Text variant="titleLg">접수 기간</Text>
          <View style={styles.sectionDivider} />
        </View>
        <View style={styles.calendar}>
          <RangeCalendar
            from={draft.from}
            to={draft.to}
            onChange={({ from, to }) => setDraft((current) => ({ ...current, from, to }))}
          />
        </View>
      </ScrollView>
      <Toast {...toast.props} bottom={space[3]} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    minHeight: 44,
    paddingVertical: space[1],
  },
  badge: {
    minWidth: 16,
    height: 16,
    borderRadius: radius.full,
    paddingHorizontal: space[1],
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    maxHeight: '84%',
  },
  content: { paddingHorizontal: space[5] },
  resetButton: { minHeight: 48, justifyContent: 'center' },
  scrollBody: { gap: space[4], paddingBottom: space[2] },
  participationSection: { gap: space[3] },
  participationOptions: { flexDirection: 'row', gap: space[2] },
  participationOption: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1.5],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.control,
    backgroundColor: color.surface,
  },
  participationOptionSelected: {
    borderColor: color.brand,
    backgroundColor: color.brandTint,
  },
  participationPersonIcon: { width: 14, height: 14 },
  sectionHeader: { gap: space[1] },
  timeSectionHeader: { marginTop: space[2] },
  sectionDivider: { height: 1, backgroundColor: color.line },
  categoryList: { marginHorizontal: -space[2], marginTop: -6 },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: space[2],
    borderRadius: radius.lg,
  },
  selection: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionSelected: { backgroundColor: color.brand, borderColor: color.brand },
  calendar: { marginHorizontal: -space[2], marginTop: -6 },
  applyButton: { marginTop: space[2] },
});

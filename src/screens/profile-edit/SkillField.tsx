import { CaretDownIcon, CaretUpIcon, CheckIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Press, Text } from '@/components/ui';
import type { ProfileTag } from '@/screens/mypage';
import { color } from '@/theme';

import { S } from './SkillField.styles';
import { MAX_SKILLS } from './skills';

// 접혀 있을 때 보이는 칩 수 (고른 칩은 이 수와 상관없이 항상 보여요)
const COLLAPSED_COUNT = 8;

type SkillFieldProps = {
  options: ProfileTag[];
  value: ProfileTag[]; // 고른 기술 (고른 순서)
  onChange: (skills: ProfileTag[]) => void;
  max?: number; // 고를 수 있는 최대 개수. 프로필은 10개, 포트폴리오는 5개
};

export function SkillField({ options, value, onChange, max = MAX_SKILLS }: SkillFieldProps) {
  const isSelected = (skill: ProfileTag) => value.some((it) => it.id === skill.id);

  // 처음 고른 기술을 앞에 두고, 그 뒤로는 순서를 고정해요 (누를 때마다 칩이 움직이지 않게)
  const [items] = useState(() => [
    ...value,
    ...options.filter((option) => !value.some((it) => it.id === option.id)),
  ]);
  const [expanded, setExpanded] = useState(false);

  const isFull = value.length >= max;
  const visibleItems = expanded
    ? items
    : items.filter((skill, index) => index < COLLAPSED_COUNT || isSelected(skill));
  const hiddenCount = items.length - visibleItems.length;

  const toggle = (skill: ProfileTag) => {
    if (isSelected(skill)) {
      onChange(value.filter((it) => it.id !== skill.id));
      return;
    }
    if (!isFull) onChange([...value, skill]);
  };

  return (
    <View style={S.wrap}>
      <View style={S.chips}>
        {visibleItems.map((skill) => {
          const selected = isSelected(skill);
          const disabled = !selected && isFull;

          return (
            <Press
              key={skill.id}
              onPress={() => toggle(skill)}
              disabled={disabled}
              accessibilityRole="checkbox"
              accessibilityLabel={skill.name}
              accessibilityState={{ checked: selected, disabled }}
              style={[S.chip, selected && S.chipSelected, disabled && S.disabled]}
            >
              {selected && <CheckIcon size={14} color={color.brandStrong} weight="bold" />}
              <Text variant="caption" color={selected ? 'brandStrong' : 'textBody'}>
                {skill.name}
              </Text>
            </Press>
          );
        })}

        {(hiddenCount > 0 || expanded) && (
          <Press
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={expanded ? '기술 스택 접기' : `기술 스택 ${hiddenCount}개 더보기`}
            accessibilityState={{ expanded }}
            style={[S.chip, S.moreChip]}
          >
            <Text variant="caption" color="textMuted">
              {expanded ? '접기' : `더보기 +${hiddenCount}`}
            </Text>
            {expanded ? (
              <CaretUpIcon size={12} color={color.textMuted} weight="bold" />
            ) : (
              <CaretDownIcon size={12} color={color.textMuted} weight="bold" />
            )}
          </Press>
        )}
      </View>

      {isFull && (
        <Text variant="caption" color="textMuted">
          최대 {max}개까지 고를 수 있어요
        </Text>
      )}
    </View>
  );
}

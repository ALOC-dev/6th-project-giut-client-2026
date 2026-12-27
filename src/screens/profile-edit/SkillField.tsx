import { CaretDownIcon, CaretUpIcon, CheckIcon, PlusIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { Alert, Platform, TextInput, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import type { ProfileTag } from '@/screens/mypage';
import { color } from '@/theme';

import { S } from './SkillField.styles';
import { MAX_SKILL_NAME_LENGTH, MAX_SKILLS, normalizeSkillName } from './skills';

// 접혀 있을 때 보이는 칩 수 (고른 칩은 이 수와 상관없이 항상 보여요)
const COLLAPSED_COUNT = 8;

const ADD_FAILED_TITLE = '기술 스택을 추가하지 못했어요';
const ADD_FAILED_MESSAGE = '잠시 후 다시 시도해 주세요';

// 웹에서는 Alert가 뜨지 않아서 브라우저 알림 창을 써요
function alertAddFailed() {
  if (Platform.OS === 'web') {
    window.alert(`${ADD_FAILED_TITLE}\n${ADD_FAILED_MESSAGE}`);
    return;
  }
  Alert.alert(ADD_FAILED_TITLE, ADD_FAILED_MESSAGE);
}

type SkillFieldProps = {
  options: ProfileTag[];
  value: ProfileTag[]; // 고른 기술 (고른 순서)
  onChange: (skills: ProfileTag[]) => void;
  // 목록에 없는 기술을 새로 만들어요. 서버에 등록하고 받은 태그를 돌려줘요
  // 만들 수 없는 상황이면(예: 세부 역할을 안 고름) 안내는 부른 쪽이 하고 null을 돌려줘요
  onCreate: (name: string) => Promise<ProfileTag | null>;
  max?: number; // 고를 수 있는 최대 개수. 프로필은 10개, 포트폴리오는 5개
};

export function SkillField({
  options,
  value,
  onChange,
  onCreate,
  max = MAX_SKILLS,
}: SkillFieldProps) {
  const isSelected = (skill: ProfileTag) => value.some((it) => it.id === skill.id);

  // 처음 고른 기술을 앞에 두고, 그 뒤로는 순서를 고정해요 (누를 때마다 칩이 움직이지 않게)
  const [items, setItems] = useState(() => [
    ...value,
    ...options.filter((option) => !value.some((it) => it.id === option.id)),
  ]);
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [creating, setCreating] = useState(false);
  const canAdd = draft.trim() !== '' && !creating;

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

  const select = (skill: ProfileTag) => {
    if (!isSelected(skill) && !isFull) onChange([...value, skill]);
    setDraft('');
    setAdding(false);
  };

  // 목록에 있으면 그 기술을 고르고, 없으면 서버에 새로 만들어서 골라요
  const handleAdd = async () => {
    const name = draft.trim();
    if (!name || creating) return;

    const existing = items.find(
      (skill) => normalizeSkillName(skill.name) === normalizeSkillName(name),
    );
    if (existing) {
      select(existing);
      return;
    }

    setCreating(true);
    try {
      const skill = await onCreate(name);
      // 만들지 않았으면 입력한 글자를 그대로 남겨 둬요
      if (!skill) return;
      // 같은 이름이 서버에 이미 있으면 기존 태그가 와서, 목록에 없을 때만 넣어요
      setItems((prev) => (prev.some((it) => it.id === skill.id) ? prev : [...prev, skill]));
      select(skill);
    } catch {
      // 입력한 글자는 남겨 둬서 바로 다시 시도할 수 있어요
      alertAddFailed();
    } finally {
      setCreating(false);
    }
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

        {!adding && (
          <Press
            onPress={() => setAdding(true)}
            disabled={isFull}
            accessibilityRole="button"
            accessibilityLabel="기술 스택 직접 입력"
            accessibilityState={{ disabled: isFull }}
            style={[S.chip, S.addChip, isFull && S.disabled]}
          >
            <PlusIcon size={12} color={color.brand} weight="bold" />
            <Text variant="caption" color="brand">
              직접 입력
            </Text>
          </Press>
        )}
      </View>

      {adding && (
        <View style={S.addRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => void handleAdd()}
            maxLength={MAX_SKILL_NAME_LENGTH}
            autoFocus
            placeholder="기술 이름 (예: Vue)"
            placeholderTextColor={color.textDisabled}
            selectionColor={color.brand}
            returnKeyType="done"
            accessibilityLabel="추가할 기술 이름"
            style={S.addInput}
          />
          {/* 등록 중에는 취소를 막아요. 취소해도 등록이 끝나면 기술이 골라져서 헷갈려요 */}
          <Press
            onPress={() => {
              setDraft('');
              setAdding(false);
            }}
            disabled={creating}
            accessibilityRole="button"
            accessibilityLabel="직접 입력 취소"
            accessibilityState={{ disabled: creating }}
            style={S.addAction}
          >
            <Text variant="caption" color={creating ? 'textDisabled' : 'textMuted'}>
              취소
            </Text>
          </Press>
          <Press
            onPress={() => void handleAdd()}
            disabled={!canAdd}
            accessibilityRole="button"
            accessibilityLabel="기술 스택 추가"
            accessibilityState={{ disabled: !canAdd, busy: creating }}
            style={S.addAction}
          >
            <Text variant="caption" color={canAdd ? 'brand' : 'textDisabled'}>
              추가
            </Text>
          </Press>
        </View>
      )}

      {isFull && (
        <Text variant="caption" color="textMuted">
          최대 {max}개까지 고를 수 있어요
        </Text>
      )}
    </View>
  );
}

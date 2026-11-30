import { PlusIcon } from 'phosphor-react-native';
import { useRef } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { Chip, Text } from '@/components/ui';
import { CountedTextArea } from '@/screens/profile-edit';
import { color, space } from '@/theme';

// TODO: 시안은 300자, API는 최대 200자. 백엔드와 맞추기
export const MAX_BIO_LENGTH = 200;

// 예시 칩. 누르면 자기소개 끝에 시작 문구를 넣어요
const BIO_STARTERS = [
  { label: '나는 어떤 사람인지', text: '저는 ' },
  { label: '해본 프로젝트', text: '해본 프로젝트는 ' },
  { label: '찾고 있는 팀', text: '찾고 있는 팀은 ' },
];

type StepBioProps = {
  value: string;
  onChange: (value: string) => void;
};

// 5단계: 자기소개. 입력 칸은 프로필 편집과 같은 걸 써요
export function StepBio({ value, onChange }: StepBioProps) {
  const inputRef = useRef<TextInputInstance>(null);

  // 이미 쓴 내용이 있으면 줄을 바꾼 뒤 시작 문구를 붙이고, 바로 이어서 쓸 수 있게 입력 칸에 포커스를 줘요
  const addStarter = (starter: string) => {
    const separator = value.length === 0 || value.endsWith('\n') ? '' : '\n';
    const next = `${value}${separator}${starter}`;
    if (next.length > MAX_BIO_LENGTH) return;
    onChange(next);
    inputRef.current?.focus();
  };

  return (
    <View style={S.container}>
      <CountedTextArea
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        maxLength={MAX_BIO_LENGTH}
        label="자기소개"
        placeholder="어떤 일을 좋아하고 어떤 팀원을 찾는지 적어 주세요"
      />

      <View style={S.starters}>
        <Text variant="label" color="textBody">
          어떤 내용이면 좋아요?
        </Text>
        <View style={S.chips}>
          {BIO_STARTERS.map(({ label, text }) => (
            <Chip
              key={label}
              label={label}
              icon={<PlusIcon size={14} color={color.textMuted} weight="bold" />}
              selected={false}
              onPress={() => addStarter(text)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: space[4],
    paddingHorizontal: space[5],
    gap: space[6],
  },
  starters: {
    gap: space[3],
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
});

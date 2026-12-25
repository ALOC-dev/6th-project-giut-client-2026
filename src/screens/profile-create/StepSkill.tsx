import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { ProfileTag } from '@/screens/mypage/myProfile';
import { MAX_SKILLS, SkillField } from '@/screens/profile-edit';
import { space } from '@/theme';

type StepSkillProps = {
  options: ProfileTag[];
  value: ProfileTag[];
  onChange: (skills: ProfileTag[]) => void;
  onCreate: (name: string) => Promise<ProfileTag>; // 직접 입력한 기술 스택 추가
};

// 4단계: 기술 스택. 프로필 편집의 기술 스택 선택을 그대로 써요
export function StepSkill({ options, value, onChange, onCreate }: StepSkillProps) {
  return (
    <ScrollView
      contentContainerStyle={S.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={S.labelRow}>
        <Text variant="label" color="textBody">
          기술 스택
        </Text>
        <Text variant="caption" color="brand" style={S.count}>
          {value.length}/{MAX_SKILLS}개 선택
        </Text>
      </View>
      <SkillField options={options} value={value} onChange={onChange} onCreate={onCreate} />
    </ScrollView>
  );
}

const S = StyleSheet.create({
  content: {
    paddingTop: space[4],
    paddingHorizontal: space[5],
    paddingBottom: space[6],
    gap: space[3],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: {
    fontWeight: '700',
  },
});

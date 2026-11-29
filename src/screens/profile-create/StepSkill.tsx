import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { ProfileTag } from '@/screens/mypage/myProfile';
import { MAX_SKILLS, MOCK_SKILL_OPTIONS, SkillField } from '@/screens/profile-edit';
import { space } from '@/theme';

type StepSkillProps = {
  value: ProfileTag[];
  onChange: (skills: ProfileTag[]) => void;
};

// 4단계: 기술 스택. 프로필 편집의 기술 스택 선택을 그대로 써요
export function StepSkill({ value, onChange }: StepSkillProps) {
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
      {/* TODO: API 연결 시 GET /api/profile/tags?type=SKILL로 교체 */}
      <SkillField options={MOCK_SKILL_OPTIONS} value={value} onChange={onChange} />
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

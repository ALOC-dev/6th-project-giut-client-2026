import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { ProfileTag } from '@/screens/mypage/myProfile';
import { MAX_SKILLS, MOCK_SKILL_OPTIONS, SkillField } from '@/screens/profile-edit';
import { space } from '@/theme';

// 임시: 서버에 만들지 않고 화면에서만 쓰는 태그 (id는 음수라 서버 태그와 겹치지 않아요)
const createTemporarySkill = async (name: string): Promise<ProfileTag> => ({
  id: -Date.now(),
  type: 'SKILL',
  name,
});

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
      {/* TODO: 프로필 생성 API 연결 시 useSkillTags, useCreateSkillTag로 교체 */}
      <SkillField
        options={MOCK_SKILL_OPTIONS}
        value={value}
        onChange={onChange}
        onCreate={createTemporarySkill}
      />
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

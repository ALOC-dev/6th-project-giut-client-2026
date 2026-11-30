import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { getRoleKey } from '@/screens/mypage/myProfile';
import {
  ActivityStatusField,
  ProfilePhotoField,
  type ActivityStatus,
} from '@/screens/profile-edit';
import { role, space } from '@/theme';

type StepPhotoProps = {
  firstRoleCode: string | undefined; // 처음 고른 세부 역할
  activityStatus: ActivityStatus;
  onChangeActivityStatus: (status: ActivityStatus) => void;
};

// 6단계: 사진과 활동 상태. 사진과 활동 상태 칸은 프로필 편집과 같은 걸 써요
export function StepPhoto({
  firstRoleCode,
  activityStatus,
  onChangeActivityStatus,
}: StepPhotoProps) {
  // 사진이 없으면 처음 고른 역할의 색으로 기본 프로필이 보여요
  const tone = role[(firstRoleCode && getRoleKey(firstRoleCode)) || 'dev'];

  return (
    <ScrollView contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>
      <ProfilePhotoField
        imageUrl={null}
        tone={tone}
        // TODO: 사진 선택 기능과 이미지 업로드 API가 생기면 연결
        onPressEdit={() => {}}
      />

      <View style={S.field}>
        <Text variant="label" color="textBody">
          활동 상태
        </Text>
        <ActivityStatusField value={activityStatus} onChange={onChangeActivityStatus} />
      </View>

      <Text variant="caption" color="textFaint" style={S.note}>
        사진과 활동 상태는 마이페이지에서 언제든 바꿀 수 있어요.
      </Text>
    </ScrollView>
  );
}

const S = StyleSheet.create({
  content: {
    paddingTop: space[6],
    paddingHorizontal: space[5],
    paddingBottom: space[6],
    gap: space[6],
  },
  field: {
    gap: space[2],
  },
  note: {
    textAlign: 'center',
  },
});

import { CheckIcon, PlusIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

type ProfileCreateDoneProps = {
  name: string;
};

// 완성 화면 가운데 내용. 아래 버튼은 ProfileCreateDoneActions
export function ProfileCreateDone({ name }: ProfileCreateDoneProps) {
  return (
    <View style={S.center}>
      <View style={S.badge}>
        <CheckIcon size={28} color={color.surface} weight="bold" />
      </View>
      <Text variant="titleLg" style={S.title} accessibilityRole="header">
        {`${name}님의 프로필이\n완성됐어요!`}
      </Text>
      <Text variant="caption" color="textMuted" style={S.title}>
        {'포트폴리오를 하나 올려두면\n팀원들이 나를 더 잘 알 수 있어요.'}
      </Text>
    </View>
  );
}

type ProfileCreateDoneActionsProps = {
  onPressPortfolio: () => void;
  onPressHome: () => void;
  homeLabel?: string; // 아래 버튼 문구. 초대받아 팀에 합류한 뒤라면 '내 팀 보기'
};

export function ProfileCreateDoneActions({
  onPressPortfolio,
  onPressHome,
  homeLabel = '홈으로 가기',
}: ProfileCreateDoneActionsProps) {
  return (
    <View style={S.actions}>
      <Button
        label="첫 포트폴리오 등록하기"
        left={<PlusIcon size={18} color={color.surface} weight="bold" />}
        onPress={onPressPortfolio}
      />
      <Button label={homeLabel} variant="secondary" onPress={onPressHome} />
    </View>
  );
}

const BADGE_SIZE = 56;

const S = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    paddingHorizontal: space[5],
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: radius.full,
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[2],
  },
  title: {
    textAlign: 'center',
  },
  actions: {
    gap: space[2],
  },
});

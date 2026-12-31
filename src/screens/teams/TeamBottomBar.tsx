import { ChatCircleIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { color, radius, space } from '@/theme';

// 보는 사람에 따라 버튼이 달라져요
// leader: 모집 마감하기 / 팀 정보 수정하기
// member: 팀장에게 문의 / 팀 탈퇴하기
// viewer: 문의하기 / 지원하기
export type TeamBottomBarProps =
  | {
      viewer: 'leader';
      closed: boolean;
      closing: boolean;
      onPressClose: () => void;
      onPressEdit: () => void;
    }
  | {
      viewer: 'member';
      leaving: boolean;
      onPressInquiry: () => void;
      onPressLeave: () => void;
    }
  | {
      viewer: 'other';
      closed: boolean;
      // 결과를 기다리는 내 지원서가 있으면 다시 지원하지 못하게 막아요
      applied?: boolean;
      onPressInquiry: () => void;
      onPressApply: () => void;
    };

export function TeamBottomBar(props: TeamBottomBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[S.wrap, { paddingBottom: insets.bottom + space[3] }]}>
      {props.viewer === 'leader' ? (
        <>
          <Button
            variant="dangerTint"
            label={props.closed ? '모집 마감됨' : '모집 마감하기'}
            disabled={props.closed}
            loading={props.closing}
            full={false}
            onPress={props.onPressClose}
            style={[S.button, S.left]}
          />
          <Button
            variant="tint"
            label="팀 정보 수정하기"
            full={false}
            onPress={props.onPressEdit}
            style={[S.button, S.right]}
          />
        </>
      ) : props.viewer === 'member' ? (
        <>
          <Button
            variant="secondary"
            label="팀장에게 문의"
            left={<ChatCircleIcon size={18} color={color.ink} />}
            full={false}
            onPress={props.onPressInquiry}
            style={[S.button, S.left]}
          />
          <Button
            variant="dangerTint"
            label="팀 탈퇴하기"
            loading={props.leaving}
            full={false}
            onPress={props.onPressLeave}
            style={[S.button, S.right]}
          />
        </>
      ) : (
        <>
          <Button
            variant="secondary"
            label="문의하기"
            left={<ChatCircleIcon size={18} color={color.ink} />}
            full={false}
            onPress={props.onPressInquiry}
            style={[S.button, S.left]}
          />
          <Button
            label={props.closed ? '모집 마감' : props.applied ? '지원 완료' : '지원하기'}
            disabled={props.closed || props.applied}
            full={false}
            onPress={props.onPressApply}
            style={[S.button, S.right]}
          />
        </>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: space[2],
    paddingTop: space[3],
    paddingHorizontal: space[4],
    backgroundColor: color.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.line,
  },
  button: {
    height: 56,
    borderRadius: radius.xl,
    paddingHorizontal: space[3],
  },
  left: {
    flex: 2,
  },
  right: {
    flex: 3,
  },
});

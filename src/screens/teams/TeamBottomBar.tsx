import { ChatCircleIcon } from 'phosphor-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Press } from '@/components/ui';
import { color, radius, space } from '@/theme';

// 보는 사람에 따라 버튼이 달라져요
// leader: 모집 마감하기 / 팀 정보 수정하기
// member: 팀장에게 문의하기 / 팀 탈퇴하기
// other: 팀장에게 문의하기 / 지원하기
// invited: (팀장에게 문의하기 아이콘) / 거절하기 / 수락하기. 이 팀이 나에게 합류 제안을 보냈을 때예요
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
      inquiring: boolean; // 팀장과의 채팅방을 여는 중
      onPressInquiry: () => void;
      onPressLeave: () => void;
    }
  | {
      viewer: 'other';
      closed: boolean;
      // 결과를 기다리는 내 지원서가 있으면 다시 지원하지 못하게 막아요
      applied?: boolean;
      inquiring: boolean;
      onPressInquiry: () => void;
      onPressApply: () => void;
    }
  | {
      viewer: 'invited';
      deciding: 'accept' | 'reject' | null; // 보내는 중인 답
      inquiring: boolean;
      onPressInquiry: () => void;
      onPressReject: () => void;
      onPressAccept: () => void;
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
            label="팀장에게 문의하기"
            left={<ChatCircleIcon size={18} color={color.ink} />}
            loading={props.inquiring}
            full={false}
            onPress={props.onPressInquiry}
            style={[S.button, S.half]}
          />
          <Button
            variant="dangerTint"
            label="팀 탈퇴하기"
            loading={props.leaving}
            full={false}
            onPress={props.onPressLeave}
            style={[S.button, S.half]}
          />
        </>
      ) : props.viewer === 'invited' ? (
        <>
          <Press
            disabled={props.inquiring}
            onPress={props.onPressInquiry}
            accessibilityRole="button"
            accessibilityLabel="팀장에게 문의하기"
            accessibilityState={{ disabled: props.inquiring, busy: props.inquiring }}
            style={S.iconButton}
          >
            {props.inquiring ? (
              <ActivityIndicator color={color.textDisabled} />
            ) : (
              <ChatCircleIcon size={22} color={color.ink} />
            )}
          </Press>
          <Button
            variant="secondary"
            label="거절하기"
            loading={props.deciding === 'reject'}
            disabled={props.deciding === 'accept'}
            full={false}
            onPress={props.onPressReject}
            style={[S.button, S.half]}
          />
          <Button
            label="수락하기"
            loading={props.deciding === 'accept'}
            disabled={props.deciding === 'reject'}
            full={false}
            onPress={props.onPressAccept}
            style={[S.button, S.half]}
          />
        </>
      ) : (
        <>
          <Button
            variant="secondary"
            label="팀장에게 문의하기"
            left={<ChatCircleIcon size={18} color={color.ink} />}
            loading={props.inquiring}
            full={false}
            onPress={props.onPressInquiry}
            style={[S.button, S.half]}
          />
          <Button
            label={props.closed ? '모집 마감' : props.applied ? '지원 완료' : '지원하기'}
            disabled={props.closed || props.applied}
            full={false}
            onPress={props.onPressApply}
            style={[S.button, S.half]}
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
  // '팀장에게 문의하기'가 한 줄에 들어가게 두 버튼을 같은 폭으로 나눠요
  half: {
    flex: 1,
  },
  iconButton: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

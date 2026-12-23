import { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Text } from '@/components/ui';
import { ROLE_CATALOG } from '@/screens/mypage';
import { MAX_DETAIL_ROLES, RoleField, type RoleSelection } from '@/screens/profile-edit';
import { space } from '@/theme';

// 세부 역할 상자를 보여줄 때 화면 아래와 띄울 간격
const REVEAL_MARGIN = space[6];

type StepRoleProps = {
  value: RoleSelection;
  onChange: (value: RoleSelection) => void;
};

// 3단계: 역할. 프로필 편집의 역할 선택을 그대로 써요
export function StepRole({ value, onChange }: StepRoleProps) {
  const frameRef = useRef<ComponentRef<typeof View>>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);

  // 새로 열린 세부 역할 상자가 목록 아래(다음 버튼 위)로 넘치면 그만큼만 살짝 스크롤해요
  const revealBottom = (bottomInWindow: number) => {
    frameRef.current?.measureInWindow((_x, y, _width, height) => {
      const overflow = bottomInWindow - (y + height - REVEAL_MARGIN);
      if (overflow <= 0) return;
      scrollRef.current?.scrollTo({ y: scrollY.current + overflow, animated: true });
    });
  };

  return (
    <View ref={frameRef} style={S.frame}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={S.content}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        <Text variant="caption" color="brand" style={S.count}>
          세부 역할 {value.roles.length}/{MAX_DETAIL_ROLES}
        </Text>
        {/* TODO: 프로필 생성 API 연결 시 useAllProfileRoles로 교체 */}
        <RoleField
          options={ROLE_CATALOG}
          value={value}
          onChange={onChange}
          onReveal={revealBottom}
        />
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  frame: {
    flex: 1,
  },
  content: {
    paddingTop: space[4],
    paddingHorizontal: space[5],
    paddingBottom: space[6],
    gap: space[2],
  },
  count: {
    alignSelf: 'flex-end',
    fontWeight: '700',
  },
});

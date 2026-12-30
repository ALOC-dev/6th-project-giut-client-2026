import { XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { Button, Card, Chip, Press, Text } from '@/components/ui';
import { color, duration, easing, useMotion } from '@/theme';

import type { InterestOption } from './interestCategories';
import { S } from './InterestBanner.styles';
import { RingingBell } from './RingingBell';

type InterestBannerProps = {
  options: InterestOption[]; // 서버가 준 관심 분야 선택지
  maxCount: number; // 고를 수 있는 최대 개수 (서버 값)
  saving: boolean; // 저장 중이면 버튼에 로딩을 보여주고 다시 누를 수 없어요
  onSubmit: (tagIds: number[]) => void;
  onClose: () => void;
};

export function InterestBanner({
  options,
  maxCount,
  saving,
  onSubmit,
  onClose,
}: InterestBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const isFull = selected.length >= maxCount;

  // 최대 개수를 다 고르면 고른 분야를 빼는 것만 할 수 있어요
  const toggle = (id: number) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      return prev.length >= maxCount ? prev : [...prev, id];
    });
  };

  const { reduced, enter, stagger } = useMotion();
  const layout = reduced ? undefined : LinearTransition.duration(duration.d3).easing(easing.out);

  return (
    <Animated.View layout={layout} style={S.wrapper}>
      <Card bordered style={S.card}>
        <View style={S.topRow}>
          <View style={S.texts}>
            <Text variant="caption" color="textMuted">
              관심 분야만 골라두면
            </Text>
            <Text variant="bodyStrong">딱 맞는 공모전을 추천해드려요</Text>
          </View>

          <Press
            style={[S.toggleButton, expanded && S.toggleButtonExpanded]}
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
          >
            <RingingBell
              ringing={!expanded}
              size={14}
              color={expanded ? color.ink : color.surface}
            />
            <Text variant="meta" color={expanded ? 'ink' : 'surface'}>
              {expanded ? '접기' : '분야 선택'}
            </Text>
          </Press>

          <Press onPress={onClose} touchSize={20} accessibilityLabel="배너 닫기">
            <XIcon size={16} color={color.textFaint} />
          </Press>
        </View>

        {expanded && (
          <>
            <View style={S.chips}>
              {options.map(({ id, label, Icon }, index) => {
                const on = selected.includes(id);
                return (
                  <Animated.View key={id} entering={enter.fadeUp(index, stagger.tight)}>
                    <Chip
                      label={label}
                      selected={on}
                      onPress={() => toggle(id)}
                      icon={<Icon size={14} color={on ? color.surface : color.textBody} />}
                    />
                  </Animated.View>
                );
              })}
            </View>

            {isFull && (
              <Text variant="caption" color="textMuted">
                최대 {maxCount}개까지 고를 수 있어요
              </Text>
            )}

            <Animated.View entering={enter.fadeUp(options.length, stagger.tight)}>
              <Button
                label={
                  selected.length > 0
                    ? `${selected.length}개 분야로 추천받기`
                    : '관심 분야를 골라주세요'
                }
                disabled={selected.length === 0}
                loading={saving}
                onPress={() => onSubmit(selected)}
                style={S.submit}
              />
            </Animated.View>
          </>
        )}
      </Card>
    </Animated.View>
  );
}

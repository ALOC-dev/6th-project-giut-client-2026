import { StyleSheet, View } from 'react-native';

import { MinusIcon, PlusIcon } from '@/components/icons';
import { Press, SegmentedControl, Text } from '@/components/ui';
import { color, space } from '@/theme';

import { MAX_TEAM_SIZE, MIN_TEAM_SIZE, type Participation } from './portfolioForm';

const STEP_BUTTON_SIZE = 28;
const STEP_TOUCH_SIZE = 44;

const PARTICIPATION_SEGMENTS = [
  { key: 'SOLO', label: '개인' },
  { key: 'TEAM', label: '팀' },
];

type ParticipationFieldProps = {
  participation: Participation;
  teamSize: number;
  onChangeParticipation: (participation: Participation) => void;
  onChangeTeamSize: (delta: number) => void; // -1 또는 +1
};

// 참여 형태. 제목 오른쪽에서 개인/팀을 고르고, 팀이면 아래에서 인원을 -/+로 정해요
export function ParticipationField({
  participation,
  teamSize,
  onChangeParticipation,
  onChangeTeamSize,
}: ParticipationFieldProps) {
  return (
    <View style={S.field}>
      <View style={S.header}>
        <Text variant="titleSm">참여 형태</Text>
        <SegmentedControl
          segments={PARTICIPATION_SEGMENTS}
          value={participation}
          onChange={(key) => onChangeParticipation(key as Participation)}
          style={S.segments}
        />
      </View>

      {participation === 'TEAM' && (
        <View style={S.teamRow}>
          <Text color="textMuted">팀 인원</Text>
          <View style={S.stepper}>
            <StepButton
              label="팀 인원 한 명 빼기"
              disabled={teamSize <= MIN_TEAM_SIZE}
              onPress={() => onChangeTeamSize(-1)}
            >
              <MinusIcon
                size={14}
                color={teamSize <= MIN_TEAM_SIZE ? color.textDisabled : color.ink}
              />
            </StepButton>
            <Text variant="bodyStrong" accessibilityLabel={`팀 인원 ${teamSize}명`}>
              {teamSize}명
            </Text>
            <StepButton
              label="팀 인원 한 명 더하기"
              disabled={teamSize >= MAX_TEAM_SIZE}
              onPress={() => onChangeTeamSize(1)}
            >
              <PlusIcon
                size={14}
                color={teamSize >= MAX_TEAM_SIZE ? color.textDisabled : color.ink}
              />
            </StepButton>
          </View>
        </View>
      )}
    </View>
  );
}

type StepButtonProps = {
  label: string;
  disabled: boolean;
  onPress: () => void;
  children: React.ReactNode;
};

// 동그란 -/+ 버튼. 보이는 크기는 28이지만 누르는 범위는 44예요
function StepButton({ label, disabled, onPress, children }: StepButtonProps) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={S.stepTouch}
    >
      <View style={S.stepCircle}>{children}</View>
    </Press>
  );
}

const S = StyleSheet.create({
  field: {
    gap: space[2.5],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  segments: {
    width: 120,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space[2],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepTouch: {
    width: STEP_TOUCH_SIZE,
    height: STEP_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircle: {
    width: STEP_BUTTON_SIZE,
    height: STEP_BUTTON_SIZE,
    borderRadius: STEP_BUTTON_SIZE / 2,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

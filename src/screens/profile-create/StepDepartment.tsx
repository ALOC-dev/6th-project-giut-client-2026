import { useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';

import { SegmentedControl, Text } from '@/components/ui';
import { MOCK_DEPARTMENTS } from '@/screens/giuthub';
import { DepartmentPicker, groupByCollege, type Department } from '@/screens/profile-edit';
import { color, radius, space } from '@/theme';

import { GRADE_SEGMENTS } from './grades';

// TODO: API 연결 시 GET /api/departments로 교체
const COLLEGES = groupByCollege(MOCK_DEPARTMENTS);

type StepDepartmentProps = {
  department: Department | undefined;
  grade: number | undefined;
  onChangeDepartment: (department: Department) => void;
  onChangeGrade: (grade: number) => void;
};

// 2단계: 학과와 학년. 학과는 바텀시트 없이 화면 안에서 바로 골라요
export function StepDepartment({
  department,
  grade,
  onChangeDepartment,
  onChangeGrade,
}: StepDepartmentProps) {
  const keyboardShown = useKeyboardShown();

  return (
    <View style={S.container}>
      <DepartmentPicker
        colleges={COLLEGES}
        value={department}
        onChange={onChangeDepartment}
        // 검색 중(키보드가 올라와 있을 때)에는 학년을 숨기고 검색 결과를 넓게 보여줘요
        listStyle={[S.list, keyboardShown && S.listExpanded]}
      />

      {!keyboardShown && (
        <View style={S.grade}>
          <Text variant="label" color="textBody">
            학년
          </Text>
          <SegmentedControl
            segments={GRADE_SEGMENTS}
            value={grade === undefined ? '' : String(grade)}
            onChange={(key) => onChangeGrade(Number(key))}
          />
        </View>
      )}
    </View>
  );
}

// 키보드가 올라와 있는지. iOS는 올라오기 시작할 때, 안드로이드는 다 올라온 뒤에 알려줘요
function useKeyboardShown() {
  const [shown, setShown] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => setShown(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setShown(false));
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return shown;
}

// 학과 한 줄 높이(52) × 5줄 + 위아래 테두리
const LIST_HEIGHT = 52 * 5 + 2;

const S = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: space[5],
    paddingHorizontal: space[5],
    gap: space[3],
  },
  // 단과대·학과 목록은 테두리 있는 상자 안에서 스크롤돼요
  // 학년이 바로 아래 보이도록 5줄 높이로 정하고, 작은 화면에서는 줄어들어요
  list: {
    flex: 0,
    flexShrink: 1,
    height: LIST_HEIGHT,
    borderWidth: 1,
    borderColor: color.lineSoft,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  // 키보드가 올라와 있으면 남은 공간을 다 써요
  listExpanded: {
    flex: 1,
    height: undefined,
  },
  grade: {
    gap: space[2],
    paddingTop: space[2],
    paddingBottom: space[2],
  },
});

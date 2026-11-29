import { XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { BottomSheet, Button, Press, Text } from '@/components/ui';
import { color } from '@/theme';

import { findDepartment, type College, type Department } from './colleges';
import { DepartmentPicker } from './DepartmentPicker';
import { S } from './DepartmentSheet.styles';

// 화면 높이 중 시트가 차지하는 비율
const SHEET_HEIGHT_RATIO = 0.85;

type DepartmentSheetProps = {
  visible: boolean;
  colleges: College[];
  value: string; // 지금 학과 이름
  onSelect: (department: Department) => void;
  onClose: () => void;
};

// 왼쪽에서 단과대를 고르고 오른쪽에서 학과를 골라요. 아래 버튼을 눌러야 확정돼요
export function DepartmentSheet({
  visible,
  colleges,
  value,
  onSelect,
  onClose,
}: DepartmentSheetProps) {
  const { height } = useWindowDimensions();
  const [draft, setDraft] = useState(() => findDepartment(colleges, value));

  const handleConfirm = () => {
    if (!draft) return;
    onSelect(draft);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel="학과 선택"
      sheetStyle={{ height: height * SHEET_HEIGHT_RATIO }}
      contentStyle={S.content}
      footer={
        <Button
          label={draft ? `${draft.name} 선택` : '학과를 선택해 주세요'}
          disabled={!draft}
          onPress={handleConfirm}
        />
      }
    >
      <View style={S.header}>
        <View style={S.headerTexts}>
          <Text variant="titleLg" accessibilityRole="header">
            학과 선택
          </Text>
          <Text variant="caption" color="textMuted">
            하나만 선택할 수 있어요
          </Text>
        </View>
        <Press
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={S.closeButton}
        >
          <XIcon size={20} color={color.ink} />
        </Press>
      </View>

      <DepartmentPicker
        colleges={colleges}
        value={draft}
        onChange={setDraft}
        searchStyle={S.search}
        listStyle={S.list}
      />
    </BottomSheet>
  );
}

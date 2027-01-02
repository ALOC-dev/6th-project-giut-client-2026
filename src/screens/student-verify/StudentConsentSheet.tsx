import { ScrollView, StyleSheet, View } from 'react-native';

import { BottomSheet, Button, Text } from '@/components/ui';
import { space } from '@/theme';

import { STUDENT_CONSENT_INTRO, STUDENT_CONSENT_SECTIONS } from './studentConsent';

type StudentConsentSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/** 학생 인증의 필수 동의 옆 '보기'를 누르면 동의 내용을 보여주는 시트 */
export function StudentConsentSheet({ visible, onClose }: StudentConsentSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="재학생 정보 수집 및 이용 동의"
      footer={<Button label="확인" onPress={onClose} />}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text variant="body" color="textBody">
          {STUDENT_CONSENT_INTRO}
        </Text>
        {STUDENT_CONSENT_SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text variant="titleSm" accessibilityRole="header">
              {section.title}
            </Text>
            {section.items.map((item) => (
              <View key={item} style={styles.item}>
                <Text variant="body" color="textBody" accessible={false}>
                  •
                </Text>
                <Text variant="body" color="textBody" style={styles.itemText}>
                  {item}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    gap: space[5],
    paddingTop: space[2],
    paddingBottom: space[3],
  },
  section: {
    gap: space[1.5],
  },
  item: {
    flexDirection: 'row',
    gap: space[2],
  },
  itemText: {
    flex: 1,
  },
});

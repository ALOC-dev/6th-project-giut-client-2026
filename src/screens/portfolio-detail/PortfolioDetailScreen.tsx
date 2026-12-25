import { ScrollView, StyleSheet, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { ErrorView } from '@/components/ui';
import type { PortfolioItem } from '@/screens/mypage';
import { color, space } from '@/theme';

import { PortfolioDescriptionSection } from './PortfolioDescriptionSection';
import { PortfolioImages } from './PortfolioImages';
import { PortfolioInfoSection } from './PortfolioInfoSection';
import { PortfolioLinkSection } from './PortfolioLinkSection';
import { PortfolioSkillSection } from './PortfolioSkillSection';

type PortfolioDetailScreenProps = {
  item: PortfolioItem;
  onPressEdit?: () => void; // 없으면 편집 버튼 숨김
};

export function PortfolioDetailScreen({ item, onPressEdit }: PortfolioDetailScreenProps) {
  return (
    <View style={S.screen}>
      <DetailHeader background="surface" onPressEdit={onPressEdit} />

      <ScrollView contentContainerStyle={S.content}>
        <PortfolioImages imageUrls={item.imageUrls} />
        <PortfolioInfoSection item={item} />
        <PortfolioSkillSection skills={item.skillTags} />
        <PortfolioDescriptionSection description={item.markdownContent} />
        <PortfolioLinkSection links={item.links} />
      </ScrollView>
    </View>
  );
}

export function PortfolioNotFoundScreen() {
  return (
    <View style={S.screen}>
      <DetailHeader background="surface" />
      {/* 다시 시도해도 같아서 버튼 없이 안내만 하고, 위 헤더로 돌아가요 */}
      <ErrorView
        title="존재하지 않는 포트폴리오예요"
        body="삭제됐거나 비공개로 바뀐 포트폴리오예요."
      />
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    paddingTop: space[2],
    paddingBottom: space[8],
  },
});

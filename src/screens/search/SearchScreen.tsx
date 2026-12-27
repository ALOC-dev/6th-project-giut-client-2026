import { CaretLeftIcon, XCircleIcon, XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import type { Contest } from '@/screens/contests/contest';
import { color } from '@/theme';

import { MAX_KEYWORD_LENGTH, normalizeKeyword } from './recentSearches';
import { S } from './SearchScreen.styles';

// 1~3위는 순위 숫자를 파랗게
const HIGHLIGHT_RANKS = 3;

type SearchScreenProps = {
  initialKeyword?: string; // 공모전 탭에서 검색 중에 열면 지금 검색어
  recentSearches: string[];
  onRemoveRecent: (keyword: string) => void;
  onClearRecent: () => void;
  topContests: Contest[] | undefined; // 인기 공모전. 못 받았거나 비었으면 섹션을 숨겨요
  onSearch: (keyword: string) => void; // 다듬은 검색어로 불러요 (빈 검색어는 부르지 않아요)
  onPressContest: (contest: Contest) => void;
  onBack: () => void;
};

// 검색 화면. 검색창, 최근 검색, 인기 공모전만 있어요
// 검색하면 결과는 공모전 탭 목록에서 보여줘요
export function SearchScreen({
  initialKeyword = '',
  recentSearches,
  onRemoveRecent,
  onClearRecent,
  topContests,
  onSearch,
  onPressContest,
  onBack,
}: SearchScreenProps) {
  const insets = useSafeAreaInsets();
  const [keyword, setKeyword] = useState(initialKeyword);

  const search = (value: string) => {
    const normalized = normalizeKeyword(value);
    if (normalized) onSearch(normalized);
  };

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          style={S.backButton}
        >
          <CaretLeftIcon size={24} color={color.ink} />
        </Press>
        <View style={S.searchBox}>
          <SearchIcon size={20} color={color.brand} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            onSubmitEditing={() => search(keyword)}
            placeholder="공모전을 검색해보세요"
            placeholderTextColor={color.textFaint}
            accessibilityLabel="공모전 검색"
            returnKeyType="search"
            maxLength={MAX_KEYWORD_LENGTH}
            autoFocus
            style={S.searchInput}
          />
          {keyword.length > 0 && (
            <Press
              onPress={() => setKeyword('')}
              accessibilityRole="button"
              touchSize={20}
              accessibilityLabel="검색어 지우기"
            >
              <XCircleIcon size={20} weight="fill" color={color.textFaint} />
            </Press>
          )}
        </View>
      </View>

      {/* 키보드가 열린 채로 칩이나 공모전을 눌러도 바로 동작하게 해요 */}
      <ScrollView contentContainerStyle={S.content} keyboardShouldPersistTaps="handled">
        {recentSearches.length > 0 && (
          <View style={S.section}>
            <View style={S.sectionHeader}>
              <Text variant="titleSm" accessibilityRole="header">
                최근 검색
              </Text>
              <Press
                onPress={onClearRecent}
                touchSize={20}
                accessibilityRole="button"
                accessibilityLabel="최근 검색 전체 삭제"
              >
                <Text variant="caption" color="textMuted">
                  전체 삭제
                </Text>
              </Press>
            </View>
            <View style={S.chips}>
              {recentSearches.map((item) => (
                <View key={item} style={S.chip}>
                  <Press
                    onPress={() => search(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item} 검색`}
                    style={S.chipLabel}
                  >
                    <Text variant="caption" numberOfLines={1}>
                      {item}
                    </Text>
                  </Press>
                  <Press
                    onPress={() => onRemoveRecent(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`최근 검색 ${item} 삭제`}
                    style={S.chipRemove}
                  >
                    <XIcon size={12} color={color.textMuted} weight="bold" />
                  </Press>
                </View>
              ))}
            </View>
          </View>
        )}

        {recentSearches.length > 0 && topContests && topContests.length > 0 && (
          <View style={S.divider} />
        )}

        {topContests && topContests.length > 0 && (
          <View style={S.section}>
            <Text variant="titleSm" accessibilityRole="header">
              인기 공모전
            </Text>
            <View>
              {topContests.map((contest, index) => (
                <Press
                  key={contest.id}
                  onPress={() => onPressContest(contest)}
                  accessibilityRole="button"
                  accessibilityLabel={`인기 ${index + 1}위, ${contest.title}`}
                  style={S.rankRow}
                >
                  <Text
                    variant="label"
                    color={index < HIGHLIGHT_RANKS ? 'brand' : 'ink'}
                    style={S.rankNumber}
                  >
                    {index + 1}
                  </Text>
                  <Text variant="body" numberOfLines={1} style={S.rankTitle}>
                    {contest.title}
                  </Text>
                </Press>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { XCircleIcon } from 'phosphor-react-native';
import {
  ActivityIndicator,
  Image,
  Platform,
  TextInput,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { color, shadow } from '@/theme';
import { LockedControls } from '@/verification';

import { HubFilterButton } from './filter/HubFilterButton';
import { styles } from './HubScreen.styles';

const SEARCH_MAX_LENGTH = 100;

type HubHeaderProps = {
  compact: boolean;
  query: string;
  onChangeQuery: (query: string) => void;
  onClearQuery: () => void;
  searching: boolean;
  filterCount: number;
  onOpenFilter: () => void;
  topInset: number;
  onLayout?: (event: LayoutChangeEvent) => void;
  locked?: boolean; // 학생 인증 전이면 검색과 필터를 눌렀을 때 인증 안내를 보여줘요
};

export function HubHeader({
  compact,
  query,
  onChangeQuery,
  onClearQuery,
  searching,
  filterCount,
  onOpenFilter,
  topInset,
  onLayout,
  locked = false,
}: HubHeaderProps) {
  const supportsLiquidGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  const controls = (
    <View style={styles.controls}>
      <View style={[styles.search, shadow.card]}>
        {supportsLiquidGlass ? (
          <GlassView
            colorScheme="light"
            glassEffectStyle="regular"
            tintColor={color.surfaceGlassTint}
            pointerEvents="none"
            style={styles.searchGlass}
          />
        ) : (
          <View pointerEvents="none" style={[styles.searchGlass, styles.searchFallback]} />
        )}
        <View pointerEvents="none" style={styles.searchHighlight} />
        <View style={styles.searchContent}>
          {searching ? (
            <ActivityIndicator
              size="small"
              color={color.textMuted}
              accessibilityLabel="검색 중"
              style={styles.searchIcon}
            />
          ) : (
            <SearchIcon />
          )}
          <TextInput
            value={query}
            onChangeText={onChangeQuery}
            placeholder="이름, 학과, 기술 스택으로 찾기"
            placeholderTextColor={color.textFaint}
            accessibilityLabel="기웃허브 사람 검색"
            returnKeyType="search"
            maxLength={SEARCH_MAX_LENGTH}
            style={styles.searchInput}
          />
          {query.length > 0 ? (
            <Press onPress={onClearQuery} touchSize={20} accessibilityLabel="검색어 지우기">
              <XCircleIcon size={20} weight="fill" color={color.textFaint} />
            </Press>
          ) : null}
        </View>
      </View>

      <HubFilterButton count={filterCount} onPress={onOpenFilter} />
    </View>
  );

  return (
    <View
      onLayout={onLayout}
      style={[styles.header, locked && styles.headerLocked, { paddingTop: topInset }]}
    >
      {!compact ? (
        <View style={styles.titleRow}>
          <Text variant="displayNumber" color="brand">
            기웃허브
          </Text>
          <Image
            source={require('../../../assets/images/giut-symbol.png')}
            resizeMode="contain"
            accessible={false}
            style={styles.titleIcon}
          />
        </View>
      ) : null}

      {locked ? <LockedControls label="사람 검색과 필터">{controls}</LockedControls> : controls}
    </View>
  );
}

const noop = () => undefined;

// 학생 인증 전의 기웃허브 헤더. 검색창과 필터는 보이기만 해요
export function LockedHubHeader() {
  const insets = useSafeAreaInsets();
  return (
    <HubHeader
      locked
      compact={false}
      query=""
      onChangeQuery={noop}
      onClearQuery={noop}
      searching={false}
      filterCount={0}
      onOpenFilter={noop}
      topInset={insets.top}
    />
  );
}

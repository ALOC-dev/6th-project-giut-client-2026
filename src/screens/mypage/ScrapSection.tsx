import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AnimatedBookmarkIcon } from '@/components/icons';
import { Card, ErrorView, LoadingView, Press, SegmentedControl, Text } from '@/components/ui';
import { ACTIVITY_LABEL } from '@/screens/contests/contest';
import { color, space } from '@/theme';
import { formatDday, getDday } from '@/utils/date';

import type { ProfileSummary } from './myProfile';
import type { PortfolioSectionStatus } from './PortfolioSection';
import { getScrapKey, type Scrap, type ScrapKind } from './scrap';
import { SectionHeader } from './SectionHeader';

const KIND_LABEL: Record<ScrapKind, string> = {
  post: '게시물',
  team: '팀',
};

const EMPTY_MESSAGE: Record<ScrapKind, string> = {
  post: '아직 스크랩한 게시물이 없어요',
  team: '아직 스크랩한 팀이 없어요',
};

// 탭 하나(게시물 또는 팀)의 목록 상태
export type ScrapListState = {
  items: Scrap[]; // 받은 페이지를 이어 붙인 목록
  status: PortfolioSectionStatus; // 첫 페이지 상태
  hasNextPage: boolean;
  loadingMore: boolean; // 다음 페이지를 받는 중
  loadMoreError: boolean; // 다음 페이지 받기에 실패했는지
};

export type ScrapSectionState = {
  kind: ScrapKind; // 보고 있는 탭
  lists: Record<ScrapKind, ScrapListState>;
  onChangeKind: (kind: ScrapKind) => void;
  onRetry: () => void; // 보고 있는 탭의 첫 페이지 다시 받기
  onLoadMore: () => void; // 보고 있는 탭의 다음 페이지 받기 (다시 시도 버튼)
};

type ScrapSectionProps = {
  scrap: ScrapSectionState;
  summary: ProfileSummary;
  onPressScrap: (scrap: Scrap) => void;
};

// 게시물 / 팀 탭. 두 목록은 서로 다른 API에서 오고 스크랩한 시각이 없어서 섞지 않아요
export function ScrapSection({ scrap: state, summary, onPressScrap }: ScrapSectionProps) {
  const { kind, lists, onChangeKind, onRetry, onLoadMore } = state;
  const list = lists[kind];
  // TODO: API 연결 전까지 해제한 스크랩을 화면 안에서만 기억해요
  // 실수로 눌러도 되돌릴 수 있게 카드는 남겨 두고 북마크만 비워요
  const [removedKeys, setRemovedKeys] = useState<string[]>([]);

  const toggle = (key: string) =>
    setRemovedKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );

  const removedOf = (target: ScrapKind) =>
    removedKeys.filter((key) => key.startsWith(`${target}-`)).length;
  const counts: Record<ScrapKind, number> = {
    post: summary.competitionScrapCount - removedOf('post'),
    team: summary.teamScrapCount - removedOf('team'),
  };
  const total = summary.scrapCount - removedKeys.length;

  return (
    <View style={S.section}>
      <SectionHeader title="스크랩" count={total} />

      <SegmentedControl
        segments={(['post', 'team'] as const).map((key) => ({
          key,
          label: KIND_LABEL[key],
          count: counts[key],
        }))}
        value={kind}
        onChange={(key) => onChangeKind(key as ScrapKind)}
      />

      {list.status === 'loading' ? (
        <LoadingView
          variant="section"
          accessibilityLabel={`스크랩한 ${KIND_LABEL[kind]} 불러오는 중`}
        />
      ) : list.status === 'error' ? (
        <ErrorView
          variant="section"
          title={`스크랩한 ${KIND_LABEL[kind]}을 불러오지 못했어요`}
          onRetry={onRetry}
          retryAccessibilityLabel={`스크랩한 ${KIND_LABEL[kind]} 다시 불러오기`}
        />
      ) : list.items.length === 0 ? (
        <View style={S.empty}>
          <Text color="textMuted">{EMPTY_MESSAGE[kind]}</Text>
        </View>
      ) : (
        <>
          {list.items.map((item) => {
            const key = getScrapKey(item);
            return (
              <ScrapCard
                key={key}
                scrap={item}
                saved={!removedKeys.includes(key)}
                onPress={() => onPressScrap(item)}
                onPressBookmark={() => toggle(key)}
              />
            );
          })}
          {list.loadingMore ? (
            <View style={S.footer}>
              <ActivityIndicator color={color.brand} accessibilityLabel="스크랩 더 불러오는 중" />
            </View>
          ) : list.loadMoreError ? (
            <ErrorView
              variant="section"
              title="더 불러오지 못했어요"
              onRetry={onLoadMore}
              retryAccessibilityLabel={`스크랩한 ${KIND_LABEL[kind]} 더 불러오기`}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

type ScrapCardProps = {
  scrap: Scrap;
  saved: boolean;
  onPress: () => void;
  onPressBookmark: () => void;
};

// 카드 본문과 북마크를 나란히 둬서 스크린리더에서도 각각 누를 수 있어요
function ScrapCard({ scrap, saved, onPress, onPressBookmark }: ScrapCardProps) {
  const { label, title, status, closed, source } = getCardContent(scrap);

  return (
    <Card corner="2xl" elevation="raised" padding={0} style={S.card}>
      <Press
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${title}, ${status}, ${source}`}
        style={S.body}
      >
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        <Text variant="titleSm" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" color="textMuted" numberOfLines={1}>
          <Text variant="caption" color={closed ? 'textFaint' : 'brand'} style={S.status}>
            {status}
          </Text>
          {`  ${source}`}
        </Text>
      </Press>

      <Press
        onPress={onPressBookmark}
        accessibilityRole="button"
        accessibilityLabel={saved ? `${title} 스크랩 해제` : `${title} 스크랩`}
        accessibilityState={{ selected: saved }}
        style={S.bookmark}
      >
        <AnimatedBookmarkIcon saved={saved} />
      </Press>
    </Card>
  );
}

function getCardContent(scrap: Scrap) {
  if (scrap.kind === 'post') {
    return {
      label: `게시물 · ${ACTIVITY_LABEL[scrap.activityType]}`,
      title: scrap.title,
      // 접수 마감일이 없으면 상시 모집이라 마감되지 않아요
      status: scrap.deadline ? formatDday(scrap.deadline) : '상시',
      closed: scrap.deadline ? getDday(scrap.deadline) < 0 : false,
      source: scrap.org,
    };
  }
  return {
    label: '팀 모집',
    title: scrap.name,
    status: scrap.closed ? '마감' : `${scrap.memberCount}/${scrap.capacity}명`,
    closed: scrap.closed,
    source: scrap.contestTitle,
  };
}

const S = StyleSheet.create({
  section: {
    gap: space[3],
  },
  card: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: color.lineSoft,
  },
  body: {
    flex: 1,
    paddingVertical: space[4],
    paddingLeft: space[4],
    gap: space[0.5],
  },
  status: {
    fontWeight: '800',
  },
  bookmark: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    paddingVertical: space[8],
    alignItems: 'center',
  },
  footer: {
    paddingVertical: space[4],
    alignItems: 'center',
  },
});

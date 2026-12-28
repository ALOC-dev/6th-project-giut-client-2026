import type { Contest } from '@/screens/contests/contest';
import { getDday, toLocalIsoDate } from '@/utils/date';

type MockContest = Omit<Contest, 'deadline' | 'activityFrom' | 'activityTo' | 'status'> & {
  daysLeft: number; // 오늘부터 마감까지 남은 날 (음수면 이미 마감)
};

// 추천 공모전 목업. TODO: 추천 API가 생기면 지우기
// 마감일을 오늘 기준으로 만들어서 언제 실행해도 D-DAY, D-6처럼 여러 상태가 보여요
const MOCK_RECOMMENDATIONS: MockContest[] = [
  {
    id: 'rec-1',
    org: '한국광고학회',
    title: '2세대 브랜드 캠페인 기획 공모전',
    daysLeft: 0,
    category: 'ADVERTISING_MARKETING',
    activityType: 'COMPETITION',
    teamCount: 3,
    views: 1820,
    scraps: 212,
  },
  {
    id: 'rec-2',
    org: '청년디자인재단',
    title: '생성형 AI 서비스 아이디어 챌린지',
    daysLeft: 6,
    category: 'AI_DATA',
    activityType: 'COMPETITION',
    teamCount: 2,
    views: 4335,
    scraps: 536,
  },
  {
    id: 'rec-3',
    org: '서울디자인센터',
    title: '공공 사이니지 UX 개선 공모전',
    daysLeft: 11,
    category: 'DESIGN_CHARACTER_WEBTOON',
    activityType: 'COMPETITION',
    teamCount: 5,
    views: 960,
    scraps: 87,
  },
  {
    id: 'rec-4',
    org: 'OO기업 커뮤니케이션',
    title: '대학생 광고 아이디어 공모전',
    daysLeft: 9,
    category: 'ADVERTISING_MARKETING',
    activityType: 'COMPETITION',
    teamCount: 6,
    views: 1312,
    scraps: 196,
  },
  {
    id: 'rec-5',
    org: '한국캠퍼스혁신연구회',
    title: '스마트 캠퍼스 연구논문 공모전',
    daysLeft: 13,
    category: 'PAPER_REPORT',
    activityType: 'COMPETITION',
    teamCount: 1,
    views: 1334,
    scraps: 146,
  },
  {
    id: 'rec-6',
    org: 'OO문화재단',
    title: '청년 문화기획 아이디어 공모전',
    daysLeft: 24,
    category: 'PLANNING_IDEA',
    activityType: 'COMPETITION',
    teamCount: 0,
    views: 640,
    scraps: 52,
  },
  {
    id: 'rec-7',
    org: 'OO테크',
    title: '모바일 앱 개발 해커톤',
    daysLeft: 3,
    category: 'WEB_MOBILE_IT',
    activityType: 'HACKATHON',
    teamCount: 8,
    views: 2210,
    scraps: 301,
  },
  {
    // 이미 마감돼서 추천에 나오지 않아요
    id: 'rec-8',
    org: 'OO출판사',
    title: '단편 시나리오 공모전',
    daysLeft: -2,
    category: 'LITERATURE_WRITING_SCENARIO',
    activityType: 'COMPETITION',
    teamCount: 4,
    views: 5000,
    scraps: 610,
  },
];

// 오늘(base) 기준 날짜로 추천 공모전 목업을 만들어요
export function createRecommendationMocks(base: Date = new Date()): Contest[] {
  return MOCK_RECOMMENDATIONS.map(({ daysLeft, ...contest }) => ({
    ...contest,
    deadline: toLocalIsoDate(base, daysLeft),
    status: daysLeft < 0 ? 'CLOSED' : 'OPEN',
    activityFrom: null,
    activityTo: null,
  }));
}

// 추천 목록: 마감 전 공모전을 조회수 순으로
// 백엔드 설명 기준, 관심 카테고리를 고르지 않았을 때의 추천과 같아요
// 홈 추천 섹션과 추천 더보기 화면이 함께 써요. TODO: 추천 API가 생기면 서버 결과로 교체
export function getRecommendedContests(contests: Contest[], base: Date = new Date()): Contest[] {
  return contests
    .filter((contest) => contest.deadline !== null && getDday(contest.deadline, base) >= 0)
    .sort((a, b) => b.views - a.views);
}

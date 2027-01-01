import type { Contest } from '@/screens/contests/contest';
import type { Person } from '@/screens/giuthub/types';
import { toLocalIsoDate } from '@/utils/date';

// 온보딩 휴대폰 미리보기에 넣는 예시 데이터. 마감일은 화면을 그릴 때의 오늘 기준이라
// 앱을 켜둔 채 날짜가 바뀌어도 지난 날짜가 보이지 않아요
const daysLater = (days: number) => toLocalIsoDate(new Date(), days);

const contest = (
  value: Pick<
    Contest,
    'id' | 'org' | 'title' | 'deadline' | 'category' | 'teamCount' | 'views' | 'scraps'
  >,
): Contest => ({
  activityType: 'COMPETITION',
  status: 'OPEN',
  activityFrom: null,
  activityTo: null,
  ...value,
});

export const getDemoDeadline = () => ({
  title: '대학생 마케팅 아이디어 경진대회',
  deadline: daysLater(0),
  category: 'ADVERTISING_MARKETING' as const,
});

export const getDemoContests = (): Contest[] => [
  contest({
    id: 'contest-1',
    org: 'OO문화재단',
    title: '청년 문화기획 아이디어 공모전',
    deadline: daysLater(0),
    category: 'PLANNING_IDEA',
    teamCount: 3,
    views: 1820,
    scraps: 212,
  }),
  contest({
    id: 'contest-2',
    org: 'OO커머스',
    title: '마케팅 챌린지 위크 시즌 3',
    deadline: daysLater(5),
    category: 'ADVERTISING_MARKETING',
    teamCount: 4,
    views: 2310,
    scraps: 305,
  }),
  contest({
    id: 'contest-3',
    org: 'OO연구원',
    title: '미래 사회 정책 논문 공모',
    deadline: daysLater(12),
    category: 'PAPER_REPORT',
    teamCount: 1,
    views: 480,
    scraps: 37,
  }),
  contest({
    id: 'contest-4',
    org: 'OO필름',
    title: '숏폼 영상 콘텐츠 공모전',
    deadline: daysLater(16),
    category: 'VIDEO_UCC_PHOTO',
    teamCount: 2,
    views: 1270,
    scraps: 154,
  }),
  contest({
    id: 'contest-5',
    org: 'OO디자인',
    title: '친환경 패키지 디자인 공모전',
    deadline: daysLater(32),
    category: 'DESIGN_CHARACTER_WEBTOON',
    teamCount: 2,
    views: 1540,
    scraps: 233,
  }),
];

const person = (value: Pick<Person, 'id' | 'name' | 'dept' | 'bio' | 'tags' | 'role'>): Person => ({
  imageUrl: null,
  positions: [],
  grade: null,
  status: null,
  ...value,
});

export const DEMO_PEOPLE: Person[] = [
  person({
    id: 'person-1',
    name: '기웃 사용자',
    dept: '인공지능학과',
    bio: 'Aspiring ML Engineer | 데이터로 문제를 풀어요',
    tags: ['Python', 'PyTorch', 'SQL'],
    role: '개발',
  }),
  person({
    id: 'person-2',
    name: '이루매1',
    dept: '디자인학과',
    bio: 'Product Designer | UI/UX 디자인과 브랜딩에 관심 있어요',
    tags: ['Figma', 'Illustrator'],
    role: '디자인',
  }),
  person({
    id: 'person-3',
    name: '이루매2',
    dept: '경영학부',
    bio: 'Aspiring PM | 스타트업 창업 동아리 회장',
    tags: ['Notion', 'Figma'],
    role: '기획',
  }),
  person({
    id: 'person-4',
    name: '이루매3',
    dept: '컴퓨터과학부',
    bio: 'Frontend Developer | React · TypeScript',
    tags: ['React', 'TypeScript'],
    role: '개발',
  }),
];

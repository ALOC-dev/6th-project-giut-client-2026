// 내 프로필 API 타입. 서버 Swagger 스키마 기준
// - 조회: GET /api/userprofile/me/profile → MyProfile
// - 수정: PUT /api/userprofile/me/profile (UpdateMyProfileRequest) → MyProfile
// 응답 스펙에 null 여부가 없어서, 등록 요청에서 필수가 아닌 값은 null일 수 있다고 봐요

export type CodeName = {
  code: string;
  name: string;
};

export type ProfileTagType = 'SKILL' | 'INTEREST';

export type ProfileTag = {
  id: number;
  type: ProfileTagType;
  name: string;
};

export type PortfolioItem = {
  id: number;
  imageUrl: string | null; // 목록에 보이는 이미지
  imageUrls: string[]; // 최대 3장 (등록 순서). imageUrl은 이 중 첫 번째
  title: string;
  caption: string;
  projectStartDate: string | null; // 'YYYY-MM-DD'
  projectEndDate: string | null; // 'YYYY-MM-DD'
  teamSize: number | null;
  roles: CodeName[];
  markdownContent: string; // API 이름은 markdown이지만 일반 글로 보여줘요
  skillTags: ProfileTag[];
  links: string[]; // 링크 주소만 와요 (최대 5개)
  showcaseOrder: number | null; // 공개 프로필에 보이는 순서. null이면 숨김
  representative: boolean;
};

export type ActivityCategory =
  'AWARD' | 'EXTERNAL_ACTIVITY' | 'CLUB' | 'INTERNSHIP' | 'CERTIFICATION';

export type ActivityHistory = {
  id: number;
  category: ActivityCategory;
  categoryName: string;
  title: string;
  organization: string;
  startMonth: string; // 'YYYY-MM'
  endMonth: string; // 'YYYY-MM'
};

export type ActivityStatus = 'LOOKING_FOR_TEAM' | 'OPEN_TO_OFFERS' | 'RESTING';

export type Profile = {
  userId: number;
  nickname: string;
  departmentName: string;
  grade: number; // 서버 값 1~5 (5 = 졸업). 화면에 쓸 때는 profile-edit/grades.ts 함수를 거쳐요
  primaryRoles: CodeName[]; // 큰 역할 (개발, 디자인 등)
  activityStatus: ActivityStatus; // 화면에 보여줄 이름은 profile-edit/activityStatus.ts에서 찾아요
  profileImageUrl: string | null;
  bio: string | null; // 최대 200자
  searchable: boolean;
  roles: CodeName[]; // 세부 역할 (최대 3개, 첫 번째가 프로필 색)
  tags: ProfileTag[];
  portfolioItems: PortfolioItem[];
  activityHistories: ActivityHistory[];
};

export type ProfileSummary = {
  portfolioCount: number;
  showcaseCount: number;
  myTeamCount: number;
  scrapCount: number;
  competitionScrapCount: number; // 마감된 공모전도 포함
  teamScrapCount: number;
  receivedProposalCount: number;
  receivedRecommendationCount: number;
  collaborationCount: number; // 참여했던 팀의 누적 수 (탈퇴·강퇴한 팀도 포함)
};

export type MyProfile = {
  profileCompleted: boolean;
  universityVerified: boolean;
  profile: Profile | null; // 프로필 미등록이면 null
  summary: ProfileSummary;
};

// 수정 요청. 보낸 값으로 통째로 덮어써요
// 이름, 학과, 포트폴리오, 활동 이력은 이 요청으로 바꾸지 않아요
export type UpdateMyProfileRequest = {
  primaryRoles: string[]; // 큰 역할 코드 (최대 4개)
  roles: string[]; // 세부 역할 코드 (최대 3개)
  activityStatus: ActivityStatus;
  grade: number;
  profileImageUrl: string | null; // 최대 2048자
  bio: string; // 최대 200자
  searchable: boolean;
  skillTagIds: number[]; // 최대 10개
  interestTagIds: number[]; // 최대 3개
};

// 프로필 API 타입. 서버 Swagger 스키마 기준
// - 조회: GET /api/userprofile/me/profile → MyProfile
// - 만들기: POST /api/userprofile/me/profile (CreateMyProfileRequest) → MyProfile
// - 수정: PUT /api/userprofile/me/profile (UpdateMyProfileRequest) → MyProfile
// - 선택지: 세부 역할, 기술 스택, 학과 (파일 맨 아래)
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
  grade: number; // 1~4학년, 5 = 5학년 이상, 6 = 졸업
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

// 만들기 요청. 수정 요청에 이름과 학과가 더 있어요 (둘 다 만든 뒤에는 바꿀 수 없어요)
export type CreateMyProfileRequest = UpdateMyProfileRequest & {
  nickname: string; // 최대 50자
  department: string; // 학과 코드 (한글 학과명도 받아요)
};

// ── 프로필 선택지 ──

// 큰 역할 코드
export type PrimaryRoleCode = 'DEVELOPMENT' | 'DESIGN' | 'PLANNING' | 'MARKETING';

// 세부 역할 조회 응답 (GET /api/profile/roles?primaryRole=)
// 큰 역할 하나에 대한 목록이라 큰 역할마다 따로 불러요
export type ProfileRoleList = {
  primaryRole: PrimaryRoleCode;
  primaryRoleName: string; // 예: '개발'
  roles: CodeName[]; // 예: { code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' }
};

// 내 관심 분야 (GET, PUT /api/users/me/interests). 프로필의 관심 분야와 같은 값이에요
export type MyInterests = {
  maxCount: number; // 고를 수 있는 최대 개수. 바뀔 수 있어서 앱에 고정하지 않아요
  selectedTagIds: number[]; // 고르지 않았거나 프로필이 없으면 빈 배열
  options: ProfileTag[]; // 선택지. 공모전 카테고리와 같아요
};

// 선택지로 받는 태그. 프로필에 붙은 태그(ProfileTag)에 관련 세부 역할이 더 있어요
export type ProfileTagOption = ProfileTag & {
  relatedRoles: CodeName[];
};

// 태그 조회 응답 (GET /api/profile/tags?type=)
export type ProfileTagList = {
  type: ProfileTagType;
  tags: ProfileTagOption[];
};

// 직접 입력한 기술 스택 추가 요청 (POST /api/profile/tags/skills)
export type CreateSkillTagRequest = {
  name: string; // 서버는 최대 80자, 앱에서는 20자로 막아요
  relatedRoleCodes: string[]; // 세부 역할 코드 (1~3개. Swagger는 0개부터지만 서버가 1개 이상을 요구해요)
};

// 같은 이름이 이미 있으면 created가 false이고 기존 태그가 와요
export type CreateSkillTagResponse = {
  created: boolean;
  skill: ProfileTagOption;
};

// 단과대 하나와 그 안의 학과들
export type CollegeDepartments = {
  code: string; // 예: 'ARTIFICIAL_INTELLIGENCE'
  name: string; // 예: '인공지능융합대학'
  departments: CodeName[]; // 예: { code: 'COMPUTER_SCIENCE', name: '컴퓨터과학부' }
};

// 학과 목록 조회 응답 (GET /api/departments). 단과대별로 묶여서 와요
export type DepartmentList = {
  colleges: CollegeDepartments[];
};

export type PublicProfileSummary = {
  userId: number;
  nickname: string;
  universityVerified: boolean;
  profileImageUrl: string | null;
  activityStatus: ActivityStatus;
  activityStatusName: string;
  primaryRoles: CodeName[] | null;
  departmentName: string;
  grade: number;
  bio: string | null;
  skills: ProfileTag[] | null;
};

export type PublicProfileListResponse = {
  profiles: PublicProfileSummary[] | null;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

export type PublicProfileListParams = {
  page?: number;
  size?: number;
  primaryRole?: PrimaryRoleCode;
  activityStatus?: ActivityStatus;
  grades?: number[];
  departments?: string[];
  keyword?: string;
};

// ── 공개 프로필에 하는 일 ──

// 추천, 추천 취소 응답 (POST, DELETE /api/profile/{userId}/recommendations)
export type RecommendationStatus = {
  userId: number;
  recommended: boolean; // 내가 이 프로필을 추천했는지
  recommendationCount: number; // 이 사용자가 받은 추천 수
};

// 차단 응답 (POST /api/users/{userId}/block). 상대가 나를 차단했는지는 알려 주지 않아요
export type BlockStatus = {
  userId: number;
  blocked: boolean; // 내가 이 사용자를 차단했는지
};

// 내가 차단한 사용자 (GET /api/users/me/blocks). 최근에 차단한 순서로 와요
export type BlockedUser = {
  userId: number;
  nickname: string;
  blockedAt: string;
};

export type BlockedUserPage = {
  users: BlockedUser[];
  page: number;
  hasNext: boolean;
};

// 신고 사유
export type ProfileReportReason =
  | 'SPAM_ADVERTISING' // 스팸·광고
  | 'FALSE_INFORMATION_IMPERSONATION' // 허위 정보·사칭
  | 'INAPPROPRIATE_BEHAVIOR' // 부적절한 행동
  | 'OTHER'; // 기타

// 신고 요청 (POST /api/profile/{userId}/reports)
export type CreateProfileReportRequest = {
  reason: ProfileReportReason;
  description: string | null; // 추가 설명 (선택, 최대 1000자)
};

// 신고 접수 응답. 같은 사람에게 검토 중(PENDING)인 신고가 있으면 409예요
export type ProfileReport = {
  id: number;
  status: 'PENDING' | 'ACTIONED' | 'DISMISSED';
  createdAt: string;
};

// ── 프로필 공유 ──

// 공유 링크 발급 응답 (POST /api/users/me/profile-share-links, /api/users/{userId}/profile-share-links)
export type ProfileShareLink = {
  id: number;
  token: string; // 공유 주소는 앱이 이 토큰으로 만들어요 (utils/profileShareLink.ts)
  createdAt: string;
  expiresAt: string; // 발급하고 3시간 뒤
};

// 공유 프로필 카드 (GET /api/profile/shares/{token})
// 공개 프로필 목록의 카드와 같은 값인데, 누구인지 알 수 있는 userId는 없어요
export type SharedProfile = Omit<PublicProfileSummary, 'userId'>;

// 공유 링크가 가리키는 사용자 (GET /api/profile/shares/{token}/target)
export type SharedProfileTarget = {
  userId: number;
};

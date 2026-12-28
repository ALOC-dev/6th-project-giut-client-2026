import type { ActivityType, Category } from '@/screens/contests/contest';

export type PublicationStatus = 'DRAFT' | 'PUBLISHED' | 'REJECTED' | 'ARCHIVED';

export type VerificationStatus =
  'AUTO_VERIFIED' | 'UNVERIFIED' | 'MANUAL_REVIEW_PENDING' | 'MANUALLY_VERIFIED' | 'REJECTED';

export type RegistrationSource = 'ADMIN' | 'USER' | 'AI' | 'UNKNOWN';

export type CompetitionUrlType = 'RECRUITMENT' | 'OFFICIAL' | 'SOURCE_ORIGINAL';

export type CompetitionParticipationType = 'INDIVIDUAL' | 'TEAM' | 'BOTH';

export type AdminCompetitionUrl = {
  id: number;
  type: CompetitionUrlType;
  url: string;
  primary: boolean;
};

// GET /api/admin/competitions 의 한 항목 (AdminCompetitionResponse)
export type AdminCompetition = {
  id: number;
  title: string;
  activityType: ActivityType | null;
  activityTypeName: string | null;
  category: Category;
  hostOrganization: string | null;
  targetParticipants: string | null;
  summary: string | null;
  prizeInfo: string | null;
  totalPrizeAmount: number | null;
  applicationStartAt: string | null;
  applicationEndAt: string | null;
  publicationStatus: PublicationStatus;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  registrationSource: RegistrationSource;
  submittedByUserId: number | null;
  submissionSourceUrl: string | null;
  urls: AdminCompetitionUrl[];
  isForEnrolledOnly: boolean | null;
  isTeam: boolean | null;
  participationType: CompetitionParticipationType | null;
};

export type AdminCompetitionList = {
  competitions: AdminCompetition[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

export type AdminCompetitionListParams = {
  page?: number;
  size?: number;
  keyword?: string;
  category?: Category;
  activityType?: ActivityType;
  publicationStatus?: PublicationStatus;
  // true: 접수 마감이 지난 것만, false: 마감일이 없거나 아직 안 지난 것만, 생략: 둘 다
  closed?: boolean;
};

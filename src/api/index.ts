export {
  getLinkableProvider,
  linkAccount,
  pendingAccountApi,
  type SocialProvider,
} from './accountLinkApi';
export { apiClient } from './client';
export {
  COMPETITION_PAGE_SIZE,
  getClosingSoonCompetitions,
  getCompetitionDetail,
  getCompetitionSchedule,
  getCompetitions,
  getMyCompetitionScraps,
  getRecommendedCompetitions,
  getTopCompetitions,
  RECOMMENDED_PAGE_SIZE,
  SCRAP_PAGE_SIZE,
  setCompetitionScrap,
  toContest,
  toContestDetail,
  type ClosingSoonParams,
  type CompetitionDetail,
  type CompetitionListParams,
  type CompetitionPage,
  type CompetitionSchedule,
  type CompetitionSort,
} from './competitionApi';
export { subscribeCompetitionChange, type CompetitionChange } from './competitionEvents';
export {
  CLOSING_SOON_PREVIEW_SIZE,
  competitionKeys,
  patchCompetitionInPages,
  useClosingSoonCompetitions,
  useClosingSoonPreview,
  useCompetitionSchedules,
  useMyCompetitionScraps,
  useRecommendedCompetitions,
  useToggleClosingSoonScrap,
  useToggleRecommendedScrap,
  useTopCompetitions,
} from './competitionQueries';
export { API_BASE_URL } from './config';
export { getApiErrorMessage, type ApiErrorBody } from './errors';
export { subscribeScrapChange, type ScrapTarget } from './scrapEvents';
export {
  getUniversityVerified,
  sendUniversityEmailCode,
  verifyUniversityEmailCode,
} from './universityEmailApi';

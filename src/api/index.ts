export { apiClient } from './client';
export {
  COMPETITION_PAGE_SIZE,
  getCompetitionDetail,
  getCompetitions,
  setCompetitionScrap,
  toContest,
  toContestDetail,
  type CompetitionDetail,
  type CompetitionListParams,
  type CompetitionPage,
  type CompetitionSort,
} from './competitionApi';
export { subscribeCompetitionChange, type CompetitionChange } from './competitionEvents';
export { API_BASE_URL } from './config';
export { getApiErrorMessage, type ApiErrorBody } from './errors';
export {
  getUniversityVerified,
  sendUniversityEmailCode,
  verifyUniversityEmailCode,
} from './universityEmailApi';

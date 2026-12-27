export { apiClient } from './client';
export {
  COMPETITION_PAGE_SIZE,
  getClosingSoonCompetitions,
  getCompetitionDetail,
  getCompetitions,
  getTopCompetitions,
  setCompetitionScrap,
  toContest,
  toContestDetail,
  type ClosingSoonParams,
  type CompetitionDetail,
  type CompetitionListParams,
  type CompetitionPage,
  type CompetitionSort,
} from './competitionApi';
export { subscribeCompetitionChange, type CompetitionChange } from './competitionEvents';
export {
  CLOSING_SOON_PREVIEW_SIZE,
  competitionKeys,
  patchCompetitionInPages,
  useClosingSoonCompetitions,
  useClosingSoonPreview,
  useToggleClosingSoonScrap,
  useTopCompetitions,
} from './competitionQueries';
export { API_BASE_URL } from './config';
export { getApiErrorMessage, type ApiErrorBody } from './errors';
export {
  getUniversityVerified,
  sendUniversityEmailCode,
  verifyUniversityEmailCode,
} from './universityEmailApi';

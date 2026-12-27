export { adminClient } from './adminClient';
export {
  getAdminLoginErrorMessage,
  loginAdmin,
  logoutAdmin,
  NotAdminError,
  type AdminLoginRequest,
  type AdminLoginResponse,
} from './adminAuthApi';
export {
  clearAdminSession,
  getAdminSession,
  saveAdminSession,
  type AdminSession,
} from './adminSession';
export { useAdminSession } from './useAdminSession';
export {
  ADMIN_COMPETITION_PAGE_SIZE,
  archiveAdminCompetition,
  getAdminCompetitions,
  reviewAdminCompetition,
  updateAdminCompetition,
  type ReviewDecision,
  type UpsertAdminCompetitionRequest,
} from './adminCompetitionApi';
export {
  adminCompetitionKeys,
  useAdminCompetitionCount,
  useAdminCompetitions,
  useArchiveAdminCompetition,
  useReviewAdminCompetition,
  type ReviewAdminCompetitionInput,
} from './adminCompetitionQueries';
export type {
  AdminCompetition,
  AdminCompetitionList,
  AdminCompetitionListParams,
  AdminCompetitionUrl,
  CompetitionParticipationType,
  CompetitionUrlType,
  PublicationStatus,
  RegistrationSource,
  VerificationStatus,
} from './adminCompetitionTypes';
export {
  getIngestionFailures,
  getIngestionFailureSummary,
  INGESTION_FAILURE_PAGE_SIZE,
  type IngestionFailure,
  type IngestionFailureList,
  type IngestionFailureListParams,
  type IngestionFailureSummary,
  type IngestionFailureType,
} from './adminIngestionApi';
export {
  adminIngestionKeys,
  useIngestionFailures,
  useIngestionFailureSummary,
} from './adminIngestionQueries';
export { ADMIN_QUERY_ROOT } from './adminQueryKeys';

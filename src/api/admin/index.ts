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
  archiveAdminCompetitions,
  createAdminCompetition,
  getAdminCompetitions,
  reviewAdminCompetition,
  updateAdminCompetition,
  type ReviewDecision,
  type ArchiveManyResult,
  type UpsertAdminCompetitionRequest,
} from './adminCompetitionApi';
export {
  adminCompetitionKeys,
  findCachedAdminCompetitionListParams,
  useAdminCompetitionCount,
  useAdminCompetitions,
  useArchiveAdminCompetition,
  useArchiveAdminCompetitions,
  useCreateAdminCompetition,
  useFreshAdminCompetition,
  useReviewAdminCompetition,
  useUpdateAdminCompetition,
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
export {
  getProfileReport,
  getProfileReports,
  MAX_REVIEW_NOTE_LENGTH,
  PROFILE_REPORT_PAGE_SIZE,
  reviewProfileReport,
  type ProfileReportDecision,
  type ProfileReportDetail,
  type ProfileReportListParams,
  type ProfileReportPage,
  type ProfileReportReason,
  type ProfileReportStatus,
  type ProfileReportSummary,
} from './adminProfileReportApi';
export {
  adminProfileReportKeys,
  useProfileReport,
  useProfileReportCount,
  useProfileReports,
  useReviewProfileReport,
  type ReviewProfileReportInput,
} from './adminProfileReportQueries';
export {
  changeUserDepartment,
  getAdminDepartments,
  revokeUniversityVerification,
} from './adminUserApi';
export {
  adminUserKeys,
  useAdminDepartments,
  useChangeUserDepartment,
  useRevokeUniversityVerification,
} from './adminUserQueries';
export { ADMIN_QUERY_ROOT } from './adminQueryKeys';

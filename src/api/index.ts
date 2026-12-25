export { apiClient } from './client';
export { API_BASE_URL } from './config';
export { getApiErrorMessage, type ApiErrorBody } from './errors';
export {
  getUniversityVerified,
  sendUniversityEmailCode,
  verifyUniversityEmailCode,
} from './universityEmailApi';

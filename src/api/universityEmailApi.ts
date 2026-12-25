import { apiClient } from './client';

const BASE_PATH = '/api/members/university-email';

export type UniversityEmailSendResponse = {
  universityEmail: string;
  expiresAt: string;
};

export type UniversityEmailVerifyResponse = {
  userId: number;
  universityEmail: string;
  universityVerifiedAt: string;
};

type UniversityEmailStatusResponse = {
  universityVerified: boolean;
};

export async function sendUniversityEmailCode(universityEmail: string) {
  const { data } = await apiClient.post<UniversityEmailSendResponse>(`${BASE_PATH}/send`, {
    universityEmail,
  });
  return data;
}

export async function verifyUniversityEmailCode(universityEmail: string, code: string) {
  const { data } = await apiClient.post<UniversityEmailVerifyResponse>(`${BASE_PATH}/verify`, {
    universityEmail,
    code,
  });
  return data;
}

export async function getUniversityVerified() {
  const { data } = await apiClient.get<UniversityEmailStatusResponse>(`${BASE_PATH}/status`);
  return data.universityVerified === true;
}

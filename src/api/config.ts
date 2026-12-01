const configuredApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

if (!configuredApiBaseUrl && !__DEV__) {
  throw new Error('EXPO_PUBLIC_API_BASE_URL is required outside development.');
}

export const API_BASE_URL = configuredApiBaseUrl ?? 'https://api.dev.giut.store';

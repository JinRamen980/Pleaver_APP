import axios from 'axios';
import { API_URL } from '@/shared/config';
import { tokenStorage } from '@/shared/lib';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10_000,
});

apiClient.interceptors.request.use(async (config) => {
  const accessToken = await tokenStorage.getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// TODO: API명세서 확정 후 401 응답 시 토큰 재발급 로직 추가

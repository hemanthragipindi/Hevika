import { api } from './client';
import { AuthTokens, LoginRequest, RegisterRequest, UserMeResponse } from '../types/auth';
import { storageService } from '../services/storageService';

export const authApi = {
  login: async (data: LoginRequest): Promise<AuthTokens> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<UserMeResponse> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    const refreshToken = await storageService.getRefreshToken();
    if (refreshToken) {
      await api.post('/auth/logout', { refresh_token: refreshToken });
    }
  },

  getMe: async (): Promise<UserMeResponse> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

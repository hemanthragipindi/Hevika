import { api } from './api';
import { AuthTokens, UserMeResponse, LoginRequest, RegisterRequest, SendOTPRequest, VerifyOTPRequest, MobileLoginRequest } from '../features/auth/types';

// The schemas expect specific shapes based on backend router.py

let refreshPromise: Promise<AuthTokens> | null = null;

export const authService = {
  login: async (data: LoginRequest): Promise<AuthTokens> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<UserMeResponse> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  sendOtp: async (data: SendOTPRequest): Promise<{message: string, otp?: string}> => {
    const response = await api.post('/auth/send-otp', data);
    return response.data;
  },

  verifyOtp: async (data: VerifyOTPRequest): Promise<{message: string}> => {
    const response = await api.post('/auth/verify-otp', data);
    return response.data;
  },

  loginMobile: async (data: MobileLoginRequest): Promise<AuthTokens> => {
    const response = await api.post('/auth/login/mobile', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  refreshToken: async (): Promise<AuthTokens> => {
    // Deduplicate refresh requests (e.g. React 18 strict mode double mounts)
    if (refreshPromise) {
      return refreshPromise;
    }
    
    // The backend uses the HttpOnly cookie for the refresh token
    refreshPromise = api.post('/auth/refresh').then(res => {
      return res.data;
    }).finally(() => {
      refreshPromise = null;
    });
    
    return refreshPromise as Promise<AuthTokens>;
  },

  getMe: async (): Promise<UserMeResponse> => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  changePassword: async (data: { current_password: string; new_password: string }): Promise<void> => {
    await api.post('/auth/change-password', data);
  },

  login2FA: async (data: { temp_token: string; code: string }): Promise<AuthTokens> => {
    const response = await api.post('/auth/login/2fa', data);
    return response.data;
  },

  setup2FA: async (): Promise<{ secret: string; provisioning_uri: string }> => {
    const response = await api.post('/auth/2fa/setup');
    return response.data;
  },

  enable2FA: async (data: { code: string }): Promise<void> => {
    await api.post('/auth/2fa/enable', data);
  },

  getSessions: async (): Promise<Session[]> => {
    const response = await api.get('/auth/sessions');
    return response.data;
  },

  revokeSession: async (jti: string): Promise<void> => {
    await api.delete(`/auth/sessions/${jti}`);
  }
};

export interface Session {
  jti: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  is_current: boolean;
}


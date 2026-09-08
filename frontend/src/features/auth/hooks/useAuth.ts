import { useCallback, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { authService } from '../../../services/auth';
import { LoginRequest, RegisterRequest } from '../types';

export const useAuth = () => {
  const store = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  const initAuth = useCallback(async () => {
    const state = useAuthStore.getState();
    state.setLoading(true);
    try {
      // First attempt to rotate token if possible (uses HttpOnly cookie)
      const tokenResponse = await authService.refreshToken();
      state.setToken(tokenResponse.access_token);
      
      // Then fetch the user profile
      const user = await authService.getMe();
      state.setUser(user);
    } catch (err) {
      // Refresh failed or no cookie exists, which is normal for an unauthenticated user
      state.logout();
    } finally {
      state.setLoading(false);
    }
  }, []);

  const login = async (data: LoginRequest) => {
    setIsSubmitLoading(true);
    setError(null);
    try {
      const tokenResponse = await authService.login(data);
      if (tokenResponse.require_2fa) {
        return { success: true, require_2fa: true, temp_token: tokenResponse.temp_token };
      }
      store.setToken(tokenResponse.access_token as string);
      const user = await authService.getMe();
      store.login(tokenResponse.access_token as string, user);
      return { success: true };
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password');
      return { success: false };
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const login2FA = async (temp_token: string, code: string) => {
    setIsSubmitLoading(true);
    setError(null);
    try {
      const tokenResponse = await authService.login2FA({ temp_token, code });
      store.setToken(tokenResponse.access_token as string);
      const user = await authService.getMe();
      store.login(tokenResponse.access_token as string, user);
      return true;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid authenticator code');
      return false;
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const register = async (data: RegisterRequest) => {
    setIsSubmitLoading(true);
    setError(null);
    try {
      await authService.register(data);
      return true;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed');
      return false;
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const sendOtp = async (phone: string, purpose: 'LOGIN' | 'REGISTER' = 'LOGIN') => {
    setIsSubmitLoading(true);
    setError(null);
    try {
      const response = await authService.sendOtp({ phone, purpose });
      return response.otp || true;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to send OTP');
      return false;
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const verifyOtp = async (phone: string, otp: string) => {
    setIsSubmitLoading(true);
    setError(null);
    try {
      await authService.verifyOtp({ phone, otp });
      return true;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid OTP');
      return false;
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const loginMobile = async (phone: string, otp: string) => {
    setIsSubmitLoading(true);
    setError(null);
    try {
      const tokenResponse = await authService.loginMobile({ phone, otp });
      if (tokenResponse.require_2fa) {
        return { success: true, require_2fa: true, temp_token: tokenResponse.temp_token };
      }
      store.setToken(tokenResponse.access_token as string);
      const user = await authService.getMe();
      store.login(tokenResponse.access_token as string, user);
      return { success: true };
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Mobile login failed');
      return { success: false };
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      store.logout();
    }
  };

  return {
    ...store,
    isSubmitLoading,
    error,
    setError,
    initAuth,
    login,
    login2FA,
    register,
    sendOtp,
    verifyOtp,
    loginMobile,
    logout,
  };
};

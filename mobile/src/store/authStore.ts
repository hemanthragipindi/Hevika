import { create } from 'zustand';
import { User } from '../types/auth';
import { storageService } from '../services/storageService';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (accessToken: string, refreshToken: string, user: User) => void;
  logout: () => Promise<void>;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setAccessToken: (token: string) => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,

  login: (accessToken: string, refreshToken: string, user: User) => {
    storageService.setTokens(accessToken, refreshToken);
    set({
      accessToken,
      refreshToken,
      user,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: async () => {
    await storageService.clearTokens();
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  setTokens: (accessToken: string, refreshToken: string) => {
    storageService.setTokens(accessToken, refreshToken);
    set({ accessToken, refreshToken, isAuthenticated: true });
  },

  setAccessToken: (token: string) => {
    storageService.setAccessToken(token);
    set({ accessToken: token, isAuthenticated: true });
  },

  setUser: (user: User) => set({ user, isAuthenticated: true }),

  setLoading: (isLoading: boolean) => set({ isLoading }),

  /**
   * Hydrate auth state from SecureStore on app launch.
   * If tokens exist, mark as authenticated — the API interceptor
   * will handle refresh if the access token is expired.
   */
  hydrate: async () => {
    try {
      const accessToken = await storageService.getAccessToken();
      const refreshToken = await storageService.getRefreshToken();

      if (accessToken && refreshToken) {
        set({
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },
}));

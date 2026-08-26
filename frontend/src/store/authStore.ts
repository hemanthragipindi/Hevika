import { create } from 'zustand';
import { User } from '../features/auth/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  setToken: (token: string) => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true, // start loading to check refresh token
  
  login: (token: string, user: User) => set({
    accessToken: token,
    user,
    isAuthenticated: true,
    isLoading: false,
  }),
  
  logout: () => set({
    accessToken: null,
    user: null,
    isAuthenticated: false,
    isLoading: false,
  }),
  
  setToken: (token: string) => set({
    accessToken: token,
    isAuthenticated: true,
  }),
  
  setUser: (user: User) => set({
    user,
    isAuthenticated: true,
  }),
  
  setLoading: (isLoading: boolean) => set({ isLoading }),
}));

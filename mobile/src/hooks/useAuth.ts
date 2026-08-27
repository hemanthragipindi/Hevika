import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth';
import { LoginRequest, RegisterRequest } from '../types/auth';
import { useAuthStore } from '../store/authStore';

export function useLogin() {
  const loginAction = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: (data: LoginRequest) => authApi.login(data),
    onSuccess: async (data) => {
      // Fetch the current user right after login since the response doesn't include it
      try {
        const user = await authApi.getMe();
        loginAction(data.access_token, data.refresh_token, user);
      } catch (err) {
        console.error('Failed to fetch user after login', err);
      }
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (data: RegisterRequest) => authApi.register(data),
    // After registration, the user usually needs to login, or the backend might return tokens.
    // In our backend, register returns UserMeResponse (no tokens), so they must login after.
  });
}

export function useLogout() {
  const logoutAction = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: async () => {
      await logoutAction();
      queryClient.clear();
    },
    onError: async () => {
      // Even if API fails, clear local state
      await logoutAction();
      queryClient.clear();
    }
  });
}

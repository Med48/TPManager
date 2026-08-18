import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthState, User, LoginRequest, Token } from '../types/auth';
import { authService } from '../services/authService';

interface AuthStore extends AuthState {
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
  refreshTokens: () => Promise<void>;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (credentials: LoginRequest) => {
        set({ isLoading: true });
        try {
          console.log('AuthStore: Starting login process');
          const response = await authService.login(credentials);
          console.log('AuthStore: Login response:', response);
          set({
            token: response.access_token,
            refreshToken: response.refresh_token,
            isAuthenticated: true,
            isLoading: false,
          });

          // Get user profile
          console.log('AuthStore: Getting user profile');
          const user = await authService.getProfile();
          console.log('AuthStore: User profile received:', user);
          set({ user });
        } catch (error) {
          console.error('AuthStore: Login error:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      refreshTokens: async () => {
        try {
          const currentRefreshToken = get().refreshToken;
          if (!currentRefreshToken) {
            throw new Error('No refresh token available');
          }

          const response = await authService.refreshToken(currentRefreshToken);
          set({
            token: response.access_token,
            refreshToken: response.refresh_token
          });
        } catch (error) {
          console.error('AuthStore: Refresh token failed:', error);
          get().logout();
          throw error;
        }
      },

      setUser: (user: User) => {
        set({ user });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },
    }),
    {
      name: 'auth-storage-v3',
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        console.log('AuthStore: Rehydrating from localStorage', state);
      },
    }
  )
);
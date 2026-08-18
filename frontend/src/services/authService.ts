import { apiService } from './api';
import type { LoginRequest, Token, User } from '../types/auth';

class AuthService {
  async login(credentials: LoginRequest): Promise<Token> {
    return apiService.post<Token>('/auth/login', credentials);
  }

  async getProfile(): Promise<User> {
    return apiService.get<User>('/auth/me');
  }

  async refreshToken(refreshToken: string): Promise<Token> {
    // Create a custom axios instance for refresh token to avoid interceptors
    const axios = (await import('axios')).default;
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

    const response = await axios.post<Token>(
      `${API_BASE_URL}/api/v1/auth/refresh`,
      {},
      {
        headers: {
          'Authorization': `Bearer ${refreshToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  }
}

export const authService = new AuthService();
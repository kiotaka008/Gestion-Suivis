import api from './api';
import type { User } from '../types/models';

export interface LoginPayload {
  email: string;
  password: string;
  /** Slug de l'organisation, requis seulement si l'email existe dans plusieurs organisations. */
  organization?: string;
  /** « Se souvenir de moi » : session de 14 jours. */
  remember?: boolean;
}

export interface AuthConfig {
  registrationEnabled: boolean;
  companySignupEnabled: boolean;
  passwordResetEnabled: boolean;
}

export interface RegisterCompanyPayload {
  company: string;
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  organization?: string;
}

export interface GoogleConfig {
  enabled: boolean;
  clientId: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', payload);
    return data;
  },

  /** Connexion avec le jeton d'identité renvoyé par Google Identity Services. */
  async loginWithGoogle(credential: string, organization?: string): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/google', { credential, organization });
    return data;
  },

  async googleConfig(): Promise<GoogleConfig> {
    const { data } = await api.get<GoogleConfig>('/auth/google/config');
    return data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async register(payload: RegisterPayload): Promise<User> {
    const { data } = await api.post<User>('/auth/register', payload);
    return data;
  },

  /** Ce que les écrans publics peuvent proposer. */
  async config(): Promise<AuthConfig> {
    const { data } = await api.get<AuthConfig>('/auth/config');
    return data;
  },

  /** Crée une organisation et son administrateur ; renvoie l'identifiant de l'organisation. */
  async registerCompany(payload: RegisterCompanyPayload): Promise<{ organization: string; organizationName: string }> {
    const { data } = await api.post<{ organization: string; organizationName: string }>('/auth/register-company', payload);
    return data;
  },

  async forgotPassword(email: string): Promise<void> {
    await api.post('/auth/forgot-password', { email });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await api.post('/auth/reset-password', { token, newPassword });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.post('/auth/change-password', { currentPassword, newPassword });
  },

  async me(): Promise<User> {
    const { data, headers } = await api.get<User>('/auth/me');

    // Si le backend répond avec du HTML au lieu de JSON,
    // c'est que ce n'est PAS le vrai endpoint d'auth.
    const contentType = String(headers['content-type'] ?? '');
    if (!contentType.includes('application/json')) {
      throw new Error('Invalid auth response');
    }

    if (!data || typeof data !== 'object' || !('id' in data)) {
      throw new Error('Invalid auth payload');
    }

    return data;
  },
};

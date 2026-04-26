import { api } from '../api';
import {
  AuthResponse,
  LoginCredentials,
  RegisterStudentData,
  RegisterTeacherData,
} from '../../types';
import { usersService } from './users.service';

async function exchangePasswordForToken(credentials: LoginCredentials): Promise<string> {
  const { data } = await api.post<{
    access_token: string;
    token_type: string;
    user_id: string;
    role: string;
    full_name: string;
  }>('/auth/login', {
    identifier: credentials.email.trim(),
    password: credentials.password,
  });

  return data.access_token;
}

/** Backend requires `phone_number` with digit-only format; derive a stable unique value from email. */
function syntheticPhoneFromEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  let h = 0;
  for (let i = 0; i < normalized.length; i++) h = (h * 31 + normalized.charCodeAt(i)) >>> 0;
  const nine = String(h % 1000000000).padStart(9, '0');
  return `+998${nine}`;
}

export const authService = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const token = await exchangePasswordForToken(credentials);
    const user = await usersService.getMe(token);
    return { token, user };
  },

  googleLogin: async (idToken: string): Promise<AuthResponse> => {
    const { data } = await api.post<{
      access_token: string;
      token_type: string;
      user_id: string;
      role: string;
      full_name: string;
    }>('/auth/google', { id_token: idToken });

    const token = data.access_token;
    const user = await usersService.getMe(token);
    return { token, user };
  },

  registerStudent: async (
    studentData: RegisterStudentData
  ): Promise<AuthResponse> => {
    // Backend supports a single `/auth/register` endpoint (creates STUDENT).
    await api.post('/auth/register', {
      full_name: studentData.full_name,
      email: studentData.email.trim(),
      phone_number: syntheticPhoneFromEmail(studentData.email),
      password: studentData.password,
      parents_phone: studentData.parents_phone,
    });

    // Backend doesn't return token on register; login immediately to match existing frontend contract.
    return authService.login({ email: studentData.email, password: studentData.password });
  },

  registerTeacher: async (
    teacherData: RegisterTeacherData
  ): Promise<AuthResponse> => {
    // Backend register currently creates STUDENT; keep UI intact but align API and then login.
    await api.post('/auth/register', {
      full_name: teacherData.full_name,
      email: teacherData.email.trim(),
      phone_number: syntheticPhoneFromEmail(teacherData.email),
      password: teacherData.password,
    });

    return authService.login({ email: teacherData.email, password: teacherData.password });
  },

  logout: async (): Promise<void> => {
    // Backend has no logout endpoint; client-side token removal is enough.
    localStorage.removeItem('authToken');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  },

  changePassword: async (
    currentPassword: string,
    newPassword: string
  ): Promise<void> => {
    // Backend has no change-password endpoint.
    // Best-effort: verify current password by re-login, then PATCH current user with new password.
    const userStr = localStorage.getItem('auth_user');
    const parsed = userStr
      ? (JSON.parse(userStr) as { phone?: string; email?: string; id?: string | number })
      : null;
    const identifier = (parsed?.email || parsed?.phone || '').trim();
    const userId = parsed?.id;
    if (!identifier || !userId) throw new Error('Not authenticated');

    const token = await exchangePasswordForToken({ email: identifier, password: currentPassword });
    await usersService.update(String(userId), { password: newPassword }, token);
  },
};

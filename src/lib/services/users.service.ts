import axios from 'axios';
import { API_BASE_URL, api } from '../api';
import { User, UserRole } from '../../types';

type BackendUserResponse = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  parents_phone?: string | null;
  status: boolean;
  created_at: string;
  updated_at: string;
  
};

function mapBackendUserToUser(u: BackendUserResponse): User {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone_number,
    role: u.role,
    status: u.status ? 'active' : 'inactive',
    parents_phone: u.parents_phone ?? undefined,
    created_at: u.created_at,
    
  };
}

function mapFrontendUserUpdateToBackendPatch(userData: Partial<User>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  if (userData.full_name !== undefined) patch.full_name = userData.full_name;
  if (userData.phone !== undefined) patch.phone_number = userData.phone;
  if (userData.password !== undefined) patch.password = userData.password;

  if (userData.role !== undefined) patch.role = userData.role;
  if (userData.status !== undefined) patch.status = userData.status === 'active';

  if (userData.parents_phone !== undefined) patch.parents_phone = userData.parents_phone;

  return patch;
}

export const usersService = {
  getMe: async (token?: string): Promise<User> => {
    const client = token
      ? axios.create({
          baseURL: API_BASE_URL,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })
      : api;

    const { data } = await client.get<BackendUserResponse>('/users/me');
    return mapBackendUserToUser(data);
  },

  getAll: async (params?: { 
    role?: string; 
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ total: number; items: User[] }> => {
    const query: Record<string, unknown> = {};
    if (params?.role) query.role = params.role;
    if (params?.status) {
      if (params.status === 'active') query.status = true;
      if (params.status === 'inactive') query.status = false;
    }
    
    // Convert 1-based page to 0-based skip
    const limit = params?.limit ?? 15;
    const skip = ((params?.page ?? 1) - 1) * limit;
    
    query.skip = skip;
    query.limit = limit;

    const { data } = await api.get<{ total: number; items: BackendUserResponse[] }>('/users', { params: query });
    return {
      total: data.total,
      items: data.items.map(mapBackendUserToUser)
    };
  },

  getById: async (id: string | number): Promise<User> => {
    const { data } = await api.get<BackendUserResponse>(`/users/${id}`);
    return mapBackendUserToUser(data);
  },

  create: async (userData: Partial<User> & { email?: string; password?: string }): Promise<User> => {
    const payload: Record<string, unknown> = {
      full_name: userData.full_name,
      email: userData.email,
      phone_number: userData.phone,
      password: userData.password,
      role: userData.role,
      parents_phone: userData.parents_phone,
    };

    const { data } = await api.post<BackendUserResponse>('/users/', payload);
    return mapBackendUserToUser(data);
  },

  update: async (id: string | number, userData: Partial<User>, token?: string): Promise<User> => {
    const client = token
      ? axios.create({
          baseURL: API_BASE_URL,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })
      : api;

    const { data } = await client.patch<BackendUserResponse>(
      `/users/${id}`,
      mapFrontendUserUpdateToBackendPatch(userData)
    );
    return mapBackendUserToUser(data);
  },

  delete: async (id: string | number): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  updateProfile: async (userData: { full_name: string; phone: string }): Promise<User> => {
    const userStr = localStorage.getItem('auth_user');
    const parsed = userStr ? (JSON.parse(userStr) as { id?: string | number }) : null;
    const id = parsed?.id;
    if (!id) throw new Error('Not authenticated');

    return usersService.update(id, {
      full_name: userData.full_name,
      phone: userData.phone,
    });
  },
};

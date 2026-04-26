import { api } from '../api';
import { Subject } from '../../types';

type BackendSubjectResponse = {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
};

function mapBackendSubjectToSubject(s: BackendSubjectResponse): Subject {
  return {
    id: s.id,
    name: s.name,
    description: s.description ?? undefined,
    created_at: s.created_at,
  };
}

export const subjectsService = {
  getAll: async (): Promise<Subject[]> => {
    const { data } = await api.get<BackendSubjectResponse[]>('/subjects');
    return data.map(mapBackendSubjectToSubject);
  },

  getById: async (id: string | number): Promise<Subject> => {
    const { data } = await api.get<BackendSubjectResponse>(`/subjects/${id}`);
    return mapBackendSubjectToSubject(data);
  },

  create: async (subjectData: { name: string; description?: string }): Promise<Subject> => {
    const { data } = await api.post<BackendSubjectResponse>('/subjects', subjectData);
    return mapBackendSubjectToSubject(data);
  },

  update: async (
    id: string | number,
    subjectData: { name?: string; description?: string }
  ): Promise<Subject> => {
    const { data } = await api.put<BackendSubjectResponse>(`/subjects/${id}`, subjectData);
    return mapBackendSubjectToSubject(data);
  },

  delete: async (id: string | number): Promise<void> => {
    await api.delete(`/subjects/${id}`);
  },
};

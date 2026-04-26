import {api} from '../api';
import { CourseCenter } from '../../types';

export const courseCentersService = {
  getAll: async () => {
    const response = await api.get<CourseCenter[]>('/course-centers');
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<CourseCenter>(`/course-centers/${id}`);
    return response.data;
  },

  create: async (data: Partial<CourseCenter>) => {
    const response = await api.post<CourseCenter>('/course-centers', data);
    return response.data;
  },

  update: async (id: string, data: Partial<CourseCenter>) => {
    const response = await api.patch<CourseCenter>(`/course-centers/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    await api.delete(`/course-centers/${id}`);
  },
};

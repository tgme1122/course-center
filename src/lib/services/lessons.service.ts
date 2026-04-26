import { api } from '../api';
import { Lesson, CreateLessonData, Group } from '../../types';

type BackendLesson = {
  id: string;
  group_id: string;
  teacher_id?: string | null;
  lesson_date: string;
  topic?: string | null;
  status?: string;
  created_at: string;
  updated_at?: string;
  group_name?: string | null;
  teacher_name?: string | null;
};

function mapBackendLessonToLesson(l: BackendLesson): Lesson {
  const group: Group | undefined = l.group_name
    ? {
        id: l.group_id,
        name: l.group_name,
        subject_id: null,
        teacher_id: null,
        price: 0,
        schedule: '',
        start_date: '',
        status: 'active',
        created_at: '',
      }
    : undefined;

  return {
    id: l.id,
    group_id: l.group_id,
    date: l.lesson_date,
    topic: l.topic ?? '',
    created_at: l.created_at,
    group,
  };
}

export const lessonsService = {
  getAll: async (params?: { 
    group_id?: string;
    page?: number;
    limit?: number;
  }): Promise<{ total: number; items: Lesson[] }> => {

    // 👉 GROUP bo‘yicha olish
    if (params?.group_id) {
      const { data } = await api.get<BackendLesson[]>(
        `/lessons/group/${params.group_id}`
      );

      return {
        total: data.length,
        items: data.map(mapBackendLessonToLesson),
      };
    }

    // 👉 GLOBAL list (admin)
    const limit = params?.limit ?? 15;
    const skip = ((params?.page ?? 1) - 1) * limit;

    const { data } = await api.get<{ total: number; items: BackendLesson[] }>(
      '/lessons', 
      {
        params: { skip, limit },
      }
    );

    return {
      total: data.total,
      items: data.items.map(mapBackendLessonToLesson),
    };
  },

  getById: async (id: string): Promise<Lesson> => {
    const response = await lessonsService.getAll();
    const found = response.items.find((l) => l.id === id);

    if (!found) {
      throw new Error('Lesson not found');
    }

    return found;
  },

  create: async (lessonData: CreateLessonData): Promise<Lesson> => {
    const payload = {
      group_id: lessonData.group_id,
      lesson_date: lessonData.date,
      topic: lessonData.topic,
    };

    const { data } = await api.post<BackendLesson>(
      '/lessons', // ✅ to‘g‘ri
      payload
    );

    return mapBackendLessonToLesson(data);
  },

  update: async (
    id: string,
    lessonData: Partial<CreateLessonData>
  ): Promise<Lesson> => {
    const payload: Record<string, unknown> = {};

    if (lessonData.group_id !== undefined) {
      payload.group_id = lessonData.group_id;
    }
    if (lessonData.date !== undefined) {
      payload.lesson_date = lessonData.date;
    }
    if (lessonData.topic !== undefined) {
      payload.topic = lessonData.topic;
    }

    const { data } = await api.put<BackendLesson>(
      `/lessons/${id}`,
      payload
    );

    return mapBackendLessonToLesson(data);
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/lessons/${id}`);
  },
};
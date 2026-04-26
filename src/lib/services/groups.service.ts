import { api } from '../api';
import { Group, CreateGroupData, User } from '../../types';

type BackendGroup = {
  id: string;
  name: string;
  subject_id?: string | null;
  teacher_id?: string | null;
  price: number;
  schedule: string;
  start_date: string;
  status: 'active' | 'finished';
  created_at: string;
  subject?: { id: string; name: string } | null;
  teacher?: { id: string; full_name: string } | null;
};

type BackendGroupStudent = {
  id: string;
  group_id: string;
  student_id: string;
  joined_date: string;
  created_at: string;
  student_name?: string | null;
  student_phone?: string | null;
};

function mapBackendGroupToGroup(g: BackendGroup): Group {
  return {
    id: g.id,
    name: g.name,
    subject_id: g.subject_id ?? null,
    teacher_id: g.teacher_id ?? null,
    price: g.price,
    schedule: g.schedule,
    start_date: g.start_date,
    status: g.status === 'finished' ? 'completed' : 'active',
    created_at: g.created_at,
    subject: g.subject ? { id: g.subject.id, name: g.subject.name, created_at: '' } : undefined,
    teacher: g.teacher
      ? {
          id: g.teacher.id,
          full_name: g.teacher.full_name,
          phone: '',
          role: 'teacher',
          status: 'active',
          created_at: '',
        }
      : undefined,
  };
}

export const groupsService = {
  getAll: async (params?: { status?: string }): Promise<Group[]> => {
    // Backend doesn't support the same `status` query; keep signature for UI compatibility.
    const { data } = await api.get<BackendGroup[]>('/groups', { params });
    return data.map(mapBackendGroupToGroup);
  },

  getById: async (id: string): Promise<Group> => {
    const { data } = await api.get<BackendGroup>(`/groups/${id}`);
    return mapBackendGroupToGroup(data);
  },

  create: async (groupData: CreateGroupData): Promise<Group> => {
    const payload = {
      ...groupData,
      // Frontend uses `start_date` string; backend expects datetime - keep as-is.
      status: groupData.status === 'completed' ? 'finished' : 'active',
    };
    const { data } = await api.post<BackendGroup>('/groups', payload);
    return mapBackendGroupToGroup(data);
  },

  update: async (id: string, groupData: Partial<CreateGroupData>): Promise<Group> => {
    const payload: Record<string, unknown> = {
      ...groupData,
    };
    if (groupData.status) payload.status = groupData.status === 'completed' ? 'finished' : 'active';
    const { data } = await api.put<BackendGroup>(`/groups/${id}`, payload);
    return mapBackendGroupToGroup(data);
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/groups/${id}`);
  },

  getStudents: async (groupId: string): Promise<User[]> => {
    // Backend models group members via `/group-students/group/{group_id}`.
    const { data } = await api.get<BackendGroupStudent[]>(`/group-students/group/${groupId}`);
    return data.map((enrollment) => ({
      id: enrollment.student_id,
      full_name: enrollment.student_name ?? 'Student',
      phone: enrollment.student_phone ?? '',
      role: 'student',
      status: 'active',
      created_at: enrollment.created_at,
    }));
  },

  addStudent: async (groupId: string, studentId: string): Promise<void> => {
    await api.post(`/group-students/enroll`, { group_id: groupId, student_id: studentId });
  },

  removeStudent: async (_groupId: string, enrollmentId: string): Promise<void> => {
    // Backend removes by enrollment record id.
    await api.delete(`/group-students/${enrollmentId}`);
  },
};

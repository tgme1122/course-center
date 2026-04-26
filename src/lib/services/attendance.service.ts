import { api } from '../api';
import { Attendance, MarkAttendanceData, Lesson, Group, User } from '../../types';

type BackendAttendance = {
  id: string;
  lesson_id: string;
  student_id: string;
  status: 'present' | 'absent' | 'late';
  comment?: string | null;
  grade?: number | null;
  created_at?: string;
  student_name?: string | null;
  student_phone?: string | null;
};

type BackendLesson = {
  id: string;
  group_id: string;
  lesson_date: string;
  topic?: string | null;
  created_at: string;
  group_name?: string | null;
};

function buildLessonStub(l: BackendLesson): Lesson {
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

function buildStudentStub(a: BackendAttendance): User {
  return {
    id: a.student_id,
    full_name: a.student_name ?? 'Student',
    phone: a.student_phone ?? '',
    role: 'student',
    status: 'active',
    created_at: '',
  };
}

function mapBackendAttendanceToAttendance(
  attendance: BackendAttendance,
  lesson?: Lesson
): Attendance {
  return {
    id: attendance.id,
    lesson_id: attendance.lesson_id,
    student_id: attendance.student_id,
    status: attendance.status,
    comment: attendance.comment ?? undefined,
    grade: attendance.grade ?? null,
    created_at: attendance.created_at ?? new Date().toISOString(),
    lesson,
    student: buildStudentStub(attendance),
  };
}

export const attendanceService = {
  getAll: async (_params?: {
    lesson_id?: string;
    student_id?: string;
  }): Promise<Attendance[]> => {
    // Backend exposes attendance only by lesson: `/attendance/lesson/{lesson_id}`.
    // For the "Attendance" screen we aggregate attendance across all accessible lessons.
    const { data: groups } = await api.get<Array<{ id: string }>>('/groups');
    const allLessons: BackendLesson[] = (
      await Promise.all(
        groups.map(async (g) => {
          const { data } = await api.get<BackendLesson[]>(`/lessons/group/${g.id}`);
          return data;
        })
      )
    ).flat();

    const allAttendance = await Promise.all(
      allLessons.map(async (lesson) => {
        const { data } = await api.get<BackendAttendance[]>(`/attendance/lesson/${lesson.id}`);
        const lessonStub = buildLessonStub(lesson);
        return data.map((a) =>
          mapBackendAttendanceToAttendance(a, {
            ...lessonStub,
            created_at: lesson.lesson_date || lesson.created_at,
          })
        );
      })
    );

    return allAttendance.flat();
  },

  getByLesson: async (lessonId: string, lesson?: Lesson): Promise<Attendance[]> => {
    const { data } = await api.get<BackendAttendance[]>(`/attendance/lesson/${lessonId}`);
    return data.map((record) => mapBackendAttendanceToAttendance(record, lesson));
  },

  markAttendance: async (attendanceData: MarkAttendanceData): Promise<Attendance> => {
    const { data } = await api.post<BackendAttendance>('/attendance', attendanceData);
    return mapBackendAttendanceToAttendance(data);
  },

  bulkMarkAttendance: async (attendanceList: MarkAttendanceData[]): Promise<Attendance[]> => {
    // Backend doesn't have bulk endpoint; keep signature by sending sequential requests.
    const results = await Promise.all(attendanceList.map((a) => attendanceService.markAttendance(a)));
    return results;
  },

  update: async (id: string, attendanceData: Partial<MarkAttendanceData>): Promise<Attendance> => {
    const payload: Record<string, unknown> = {};
    if (attendanceData.status !== undefined) payload.status = attendanceData.status;
    if (attendanceData.comment !== undefined) payload.comment = attendanceData.comment;
    if (attendanceData.grade !== undefined) payload.grade = attendanceData.grade;
    const { data } = await api.put<BackendAttendance>(`/attendance/${id}`, payload);
    return mapBackendAttendanceToAttendance(data);
  },

  delete: async (_id: string): Promise<void> => {
    // Backend doesn't expose delete attendance; keep API compatibility (no-op).
    return;
  },
};

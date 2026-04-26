/**
 * Centralized Query Keys Factory
 * Following the pattern: [entity, scope, params]
 */
export const queryKeys = {
  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: (params: any) => [...queryKeys.users.lists(), params] as const,
    details: () => [...queryKeys.users.all, 'detail'] as const,
    detail: (id: string | number) => [...queryKeys.users.details(), String(id)] as const,
    me: () => [...queryKeys.users.all, 'me'] as const,
  },
  groups: {
    all: ['groups'] as const,
    lists: () => [...queryKeys.groups.all, 'list'] as const,
    list: (params: any) => [...queryKeys.groups.lists(), params] as const,
    details: () => [...queryKeys.groups.all, 'detail'] as const,
    detail: (id: string | number) => [...queryKeys.groups.details(), String(id)] as const,
  },
  lessons: {
    all: ['lessons'] as const,
    lists: () => [...queryKeys.lessons.all, 'list'] as const,
    list: (params: any) => [...queryKeys.lessons.lists(), params] as const,
    details: () => [...queryKeys.lessons.all, 'detail'] as const,
    detail: (id: string | number) => [...queryKeys.lessons.details(), String(id)] as const,
  },
  subjects: {
    all: ['subjects'] as const,
    lists: () => [...queryKeys.subjects.all, 'list'] as const,
  },
  attendance: {
    all: ['attendance'] as const,
    reports: () => [...queryKeys.attendance.all, 'report'] as const,
    report: (groupId: string, month: string, year: string) => 
      [...queryKeys.attendance.reports(), { groupId, month, year }] as const,
  },
  stats: {
    all: ['stats'] as const,
    admin: () => [...queryKeys.stats.all, 'admin'] as const,
    teacher: (id: string | number) => [...queryKeys.stats.all, 'teacher', String(id)] as const,
    student: (id: string | number) => [...queryKeys.stats.all, 'student', String(id)] as const,
  }
};

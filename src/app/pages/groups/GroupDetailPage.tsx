import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Calendar,
  GraduationCap,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  Users,
  Info,
  History,
  ClipboardCheck,
  ChevronLeft,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Checkbox } from '../../components/ui/checkbox';
import { ScrollArea } from '../../components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';
import { AttendanceHistoryMatrix } from '../../components/ui/AttendanceHistoryMatrix';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { attendanceService } from '../../../lib/services/attendance.service';
import { groupsService } from '../../../lib/services/groups.service';
import { lessonsService } from '../../../lib/services/lessons.service';
import { usersService } from '../../../lib/services/users.service';
import { queryClient } from '../../../lib/queryClient';
import { getApiErrorMessage } from '../../../lib/api';
import { useTranslation } from 'react-i18next';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { useAuthStore } from '../../../stores/authStore';
import type { Attendance, AttendanceStatus, Lesson, User } from '../../../types';
import i18next from 'i18next';

type TeacherViewMode = 'today' | 'date' | 'month';
type AttendanceDraft = Record<
  string,
  Record<
    string,
    {
      status: AttendanceStatus;
      grade: string;
    }
  >
>;

function isSameDay(date: string, target: Date) {
  const current = new Date(date);
  return (
    current.getFullYear() === target.getFullYear() &&
    current.getMonth() === target.getMonth() &&
    current.getDate() === target.getDate()
  );
}

function toMonthKey(date: string) {
  const current = new Date(date);
  return `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
}

function buildMonthOptions(startDate: string) {
  const start = startDate ? new Date(startDate) : new Date();
  const end = new Date();
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const items: Array<{ key: string; label: string }> = [];

  while (cursor <= end) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    items.push({
      key,
      label: cursor.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return items.reverse();
}

function buildAttendanceLookup(lessons: Lesson[], entries: Attendance[][]) {
  return lessons.reduce<Record<string, Record<string, Attendance | undefined>>>((acc, lesson, index) => {
    const lessonEntries = entries[index] ?? [];
    acc[lesson.id] = lessonEntries.reduce<Record<string, Attendance | undefined>>((lessonMap, item) => {
      lessonMap[item.student_id] = item;
      return lessonMap;
    }, {});
    return acc;
  }, {});
}

export function GroupDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const groupId = id || '';
  const user = useAuthStore((state) => state.user);

  const [activeTab, setActiveTab] = useState('overview');
  const [isStudentDialogOpen, setIsStudentDialogOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isLessonDialogOpen, setIsLessonDialogOpen] = useState(false);
  const [lessonDate, setLessonDate] = useState('');
  const [lessonTopic, setLessonTopic] = useState('');
  const [teacherViewMode, setTeacherViewMode] = useState<TeacherViewMode>('today');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMonthKey, setSelectedMonthKey] = useState('');
  const [attendanceDrafts, setAttendanceDrafts] = useState<AttendanceDraft>({});

  // Lesson edit/delete state
  const [isEditLessonOpen, setIsEditLessonOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editLessonDate, setEditLessonDate] = useState('');
  const [editLessonTopic, setEditLessonTopic] = useState('');
  const [isDeleteLessonOpen, setIsDeleteLessonOpen] = useState(false);
  const [deletingLesson, setDeletingLesson] = useState<Lesson | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['group-detail', groupId, user?.id, user?.role],
    enabled: !!groupId && !!user,
    queryFn: async () => {
      const group = await groupsService.getById(groupId);
      if (user?.role === 'teacher' && group.teacher_id !== user.id) {
        throw new Error('You can only open groups assigned to you.');
      }

      const [students, lessons, allStudents] = await Promise.all([
        groupsService.getStudents(groupId),
        lessonsService.getAll({ group_id: groupId }),
        user?.role === 'admin' ? usersService.getAll({ role: 'student' }) : Promise.resolve([]),
      ]);

      const lessonList = Array.isArray(lessons) ? lessons : lessons?.items || [];
      const sortedLessons = [...lessonList].sort(
        (left, right) => new Date(left.date).getTime() - new Date(right.date).getTime()
      );

      const attendanceEntries = await Promise.all(
        sortedLessons.map((lesson) => attendanceService.getByLesson(lesson.id, lesson).catch(() => []))
      );

      return {
        group,
        students,
        lessons: sortedLessons,
        attendanceByLessonId: buildAttendanceLookup(sortedLessons, attendanceEntries),
        availableStudents: (Array.isArray(allStudents) ? allStudents : allStudents?.items || []).filter(
          (student: User) => !students.some((groupStudent: User) => groupStudent.id === student.id)
        ),
      };
    },
  });

  const addStudentMutation = useMutation({
    mutationFn: (studentIds: string[]) => 
      Promise.all(studentIds.map(id => groupsService.addStudent(groupId, id))),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-detail', groupId] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success(t('common.success'));
      setSelectedStudentIds([]);
      setIsStudentDialogOpen(false);
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const createLessonMutation = useMutation({
    mutationFn: () =>
      lessonsService.create({
        group_id: groupId,
        date: lessonDate,
        topic: lessonTopic,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-detail', groupId] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
      toast.success(t('common.success'));
      setLessonDate('');
      setLessonTopic('');
      setIsLessonDialogOpen(false);
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const updateLessonMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { date: string; topic: string } }) =>
      lessonsService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-detail', groupId] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
      toast.success(t('common.success'));
      setIsEditLessonOpen(false);
      setEditingLesson(null);
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (id: string) => lessonsService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-detail', groupId] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
      toast.success(t('common.success'));
      setIsDeleteLessonOpen(false);
      setDeletingLesson(null);
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const saveAttendanceMutation = useMutation({
    mutationFn: async () => {
      if (!data) return;

      const requests = data.students.flatMap((student) =>
        currentMonthLessons.map((lesson) => {
          const draft = attendanceDrafts[lesson.id]?.[student.id];
          if (!draft) return null;

          const existing = data.attendanceByLessonId[lesson.id]?.[student.id];
          const grade = draft.grade === '' ? null : Number(draft.grade);
          const payload = {
            lesson_id: lesson.id,
            student_id: student.id,
            status: draft.status,
            grade: Number.isFinite(grade) ? grade : null,
          };

          if (existing) {
            return attendanceService.update(existing.id, payload);
          }

          return attendanceService.markAttendance(payload);
        })
      );

      await Promise.all(requests.filter(Boolean));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-detail', groupId] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success(t('common.success'));
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError));
    },
  });

  const monthOptions = useMemo(
    () => buildMonthOptions(data?.group.start_date || new Date().toISOString()),
    [data?.group.start_date]
  );

  const currentMonthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const currentMonthLessons = useMemo(
    () => (data?.lessons ?? []).filter((lesson) => toMonthKey(lesson.date) === currentMonthKey),
    [data?.lessons, currentMonthKey]
  );

  const todayLessons = useMemo(
    () => (data?.lessons ?? []).filter((lesson) => isSameDay(lesson.date, new Date())),
    [data?.lessons]
  );

  const historyLessons = useMemo(() => {
    if (!data) return [];

    if (teacherViewMode === 'date' && selectedDate) {
      return data.lessons.filter((lesson) => lesson.date.slice(0, 10) === selectedDate);
    }

    if (teacherViewMode === 'month' && selectedMonthKey) {
      return data.lessons.filter((lesson) => toMonthKey(lesson.date) === selectedMonthKey);
    }

    return (data.lessons ?? []);
  }, [data, selectedDate, selectedMonthKey, teacherViewMode]);

  useEffect(() => {
    if (!data || user?.role !== 'teacher') return;

    const nextDrafts = currentMonthLessons.reduce<AttendanceDraft>((lessonDrafts, lesson) => {
      lessonDrafts[lesson.id] = data.students.reduce<AttendanceDraft[string]>((studentDrafts, student) => {
        const existing = data.attendanceByLessonId[lesson.id]?.[student.id];
        studentDrafts[student.id] = {
          status: existing?.status ?? 'present',
          grade: existing?.grade == null ? '' : String(existing.grade),
        };
        return studentDrafts;
      }, {});
      return lessonDrafts;
    }, {});

    setAttendanceDrafts(nextDrafts);
  }, [data, currentMonthLessons, user?.role]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
        {error instanceof Error ? error.message : 'Group not found'}
      </div>
    );
  }

  const { group, students, lessons, attendanceByLessonId, availableStudents } = data;

  const updateDraft = (
    lessonId: string,
    studentId: string,
    patch: Partial<{ status: AttendanceStatus; grade: string }>
  ) => {
    setAttendanceDrafts((current) => ({
      ...current,
      [lessonId]: {
        ...(current[lessonId] ?? {}),
        [studentId]: {
          status: current[lessonId]?.[studentId]?.status ?? 'present',
          grade: current[lessonId]?.[studentId]?.grade ?? '',
          ...patch,
        },
      },
    }));
  };

  const toggleStatus = (lessonId: string, studentId: string) => {
    const currentStatus = attendanceDrafts[lessonId]?.[studentId]?.status;
    const newStatus: AttendanceStatus = currentStatus === 'present' ? 'absent' : 'present';
    updateDraft(lessonId, studentId, { status: newStatus });
  };

  const handleGradeChange = (lessonId: string, studentId: string, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    if (numericValue === '') {
      updateDraft(lessonId, studentId, { grade: '' });
      return;
    }
    const num = Math.min(100, Math.max(0, parseInt(numericValue, 10)));
    updateDraft(lessonId, studentId, { grade: String(num) });
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Premium Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2.5rem] bg-card p-8 shadow-2xl transition-soft hover:shadow-primary/5"
      >
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/5 blur-3xl opacity-50" />
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-success/5 blur-3xl opacity-50" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-6">
             <Link to="/groups">
                <button className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/50 text-muted-foreground transition-soft hover:bg-primary hover:text-white group">
                  <ChevronLeft className="h-6 w-6 transition-transform group-hover:-translate-x-0.5" />
                </button>
             </Link>
             <div>
                <div className="mb-1.5 flex items-center gap-2">
                  <div className="flex h-6 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 text-[10px] font-bold uppercase tracking-widest text-primary">
                    <GraduationCap className="h-3 w-3" />
                    {group.subject?.name}
                  </div>
                  <div className="flex h-6 items-center gap-1.5 rounded-full bg-success/10 px-2.5 text-[10px] font-bold uppercase tracking-widest text-success">
                    <Calendar className="h-3 w-3" />
                    {group.schedule}
                  </div>
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-gradient">{group.name}</h1>
                <p className="mt-1 text-sm font-medium text-muted-foreground">
                  {t('groups.detail.header.manager')} <span className="text-foreground">{group.teacher?.full_name || t('groups.detail.header.unassigned')}</span>
                </p>
             </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
             {user?.role === 'admin' && (
                <Button 
                   variant="outline" 
                   onClick={() => setIsStudentDialogOpen(true)}
                   className="rounded-2xl border-border/60 font-bold px-6 h-12"
                >
                   <Users className="mr-2 h-4.5 w-4.5" />
                   {t('groups.detail.header.add_student')}
                </Button>
             )}
             {(user?.role === 'admin' || user?.role === 'teacher') && (
                <Button 
                   onClick={() => setIsLessonDialogOpen(true)}
                   className="rounded-2xl primary-gradient font-bold px-6 h-12 shadow-lg shadow-primary/20"
                >
                   <Plus className="mr-2 h-4.5 w-4.5" />
                   {t('groups.detail.header.create_lesson')}
                </Button>
             )}
          </div>
        </div>
      </motion.div>

      {/* Modern Tabs Navigation */}
      <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between sticky top-24 z-10 py-1">
          <TabsList>
            <TabsTrigger value="overview">
              <Info className="h-4 w-4" />
              {t('groups.detail.tabs.overview')}
            </TabsTrigger>
            <TabsTrigger value="attendance">
              <ClipboardCheck className="h-4 w-4" />
              {t('groups.detail.tabs.attendance')}
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="h-4 w-4" />
              {t('groups.detail.tabs.history')}
            </TabsTrigger>
            <TabsTrigger value="lessons">
              <BookOpen className="h-4 w-4" />
              {t('groups.detail.tabs.lessons')}
            </TabsTrigger>
            <TabsTrigger value="students">
              <Users className="h-4 w-4" />
              {t('groups.detail.tabs.students')}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview">
           <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card variant="glass" className="border-none shadow-xl">
                 <CardHeader>
                    <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{t('groups.detail.overview.general')}</CardTitle>
                 </CardHeader>
                 <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                       <span className="text-sm text-muted-foreground">{t('groups.detail.overview.subject')}</span>
                       <span className="font-bold">{group.subject?.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                       <span className="text-sm text-muted-foreground">{t('groups.detail.overview.price')}</span>
                       <span className="font-bold text-success">{formatCurrency(group.price)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                       <span className="text-sm text-muted-foreground">{t('groups.detail.overview.start_date')}</span>
                       <span className="font-bold">{formatDate(group.start_date)}</span>
                    </div>
                 </CardContent>
              </Card>

              <Card variant="glass" className="border-none shadow-xl">
                 <CardHeader>
                    <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{t('groups.detail.overview.enrolled')}</CardTitle>
                 </CardHeader>
                 <CardContent className="flex flex-col items-center justify-center py-6">
                    <div className="text-5xl font-bold text-gradient mb-2">{students.length}</div>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{t('groups.detail.overview.active_learners')}</p>
                 </CardContent>
              </Card>

              <Card variant="glass" className="border-none shadow-xl">
                 <CardHeader>
                    <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{t('groups.detail.overview.status')}</CardTitle>
                 </CardHeader>
                 <CardContent className="flex flex-col items-center justify-center py-6">
                    <div className={`text-2xl font-bold uppercase tracking-widest mb-2 ${group.status === 'active' ? 'text-success' : 'text-warning'}`}>
                       {t(`groups.status.${group.status}`)}
                    </div>
                    <div className="h-2 w-32 rounded-full bg-accent relative overflow-hidden">
                       <div className="absolute left-0 top-0 h-full bg-success rounded-full w-[100%]" />
                    </div>
                 </CardContent>
              </Card>
           </div>
        </TabsContent>

        <TabsContent value="attendance">
           <Card variant="glass" className="border-none shadow-xl overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between pb-8 border-b border-border/40">
                <div>
                  <CardTitle>{t('groups.detail.attendance.current_month')}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {t('groups.detail.attendance.lessons_count', { month: new Date().toLocaleDateString(i18next.language, { month: 'long', year: 'numeric' }), count: currentMonthLessons.length })}
                  </p>
                </div>
                <Button
                  disabled={currentMonthLessons.length === 0 || saveAttendanceMutation.isPending}
                  onClick={() => saveAttendanceMutation.mutate()}
                  className="rounded-xl px-8"
                >
                  {saveAttendanceMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4.5 w-4.5" />
                  )}
                  {saveAttendanceMutation.isPending ? t('common.saving') : t('common.save')}
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {students.length === 0 || currentMonthLessons.length === 0 ? (
                  <div className="py-20 text-center">
                    <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-accent/50 text-muted-foreground">
                       <ClipboardCheck className="h-10 w-10" />
                    </div>
                    <p className="text-lg font-bold">{t('groups.detail.attendance.no_lessons')}</p>
                    <p className="text-sm text-muted-foreground">{t('groups.detail.attendance.create_first')}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead>
                        <tr className="bg-accent/40">
                          <th className="sticky left-0 z-10 min-w-52 border-b border-border bg-card/60 backdrop-blur-md px-6 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                            {t('groups.detail.attendance.students_table')}
                          </th>
                          {currentMonthLessons.map((lesson) => (
                            <th key={lesson.id} className="min-w-44 border-b border-border px-4 py-4 text-left align-top">
                              <p className="text-xs font-medium">{formatDate(lesson.date)}</p>
                              <p className="mt-0.5 text-xs font-bold text-muted-foreground">
                                {lesson.topic || t('groups.detail.attendance.topic_empty')}
                              </p>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => (
                          <tr key={student.id} className="transition-colors duration-150 hover:bg-accent/30">
                            <td className="sticky left-0 z-10 border-b border-border/50 bg-background px-6 py-3">
                              <p className="text-sm font-bold">{student.full_name}</p>
                              <p className="text-xs text-muted-foreground">{student.phone || 'Telefon yo\'q'}</p>
                            </td>
                            {currentMonthLessons.map((lesson) => {
                              const draft = attendanceDrafts[lesson.id]?.[student.id];
                              const isPresent = draft?.status === 'present';
                              
                              // Check if lesson is today
                              const today = new Date();
                              const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                              const isToday = lesson.date.startsWith(todayStr);

                              return (
                                <td
                                  key={`${student.id}-${lesson.id}`}
                                  className="border-b border-border/50 px-4 py-3 align-top"
                                >
                                  <div className="space-y-2 rounded-xl bg-accent/40 p-3">
                                    {isToday ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => toggleStatus(lesson.id, student.id)}
                                          className={`inline-flex rounded-lg px-3 py-1 text-xs font-bold transition-all duration-200 cursor-pointer select-none ${
                                            isPresent
                                              ? 'bg-success/15 text-success hover:bg-success/25'
                                              : 'bg-danger/15 text-danger hover:bg-danger/25'
                                          }`}
                                        >
                                          {isPresent ? t('groups.detail.attendance.present') : t('groups.detail.attendance.absent')}
                                        </button>
                                        <div>
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            placeholder={t('groups.detail.attendance.grade')}
                                            value={draft?.grade ?? ''}
                                            onChange={(e) => handleGradeChange(lesson.id, student.id, e.target.value)}
                                            className="h-7 w-16 rounded-lg border border-border/40 bg-background/50 px-2 text-xs font-bold text-center outline-none focus:ring-1 focus:ring-primary/40 transition-all"
                                          />
                                        </div>
                                      </>
                                    ) : (
                                      <>
                                        <div
                                          className={`inline-flex rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                                            isPresent
                                              ? 'bg-success/10 text-success'
                                              : 'bg-danger/10 text-danger'
                                          }`}
                                        >
                                          {isPresent ? t('groups.detail.attendance.present') : t('groups.detail.attendance.absent')}
                                        </div>
                                        <div className="flex flex-col gap-1.5 border-t border-border/20 pt-2 text-[10px] font-bold uppercase tracking-tight">
                                          {draft?.grade !== undefined && draft?.grade !== null && draft?.grade !== '' ? (
                                            <div className="flex items-center gap-1.5 text-primary">
                                              <div className="flex h-5 w-5 items-center justify-center rounded-md bg-primary/10">
                                                <Star className="h-3 w-3 fill-current" />
                                              </div>
                                              <span>{t('groups.detail.attendance.grade')}: {draft.grade}</span>
                                            </div>
                                          ) : (
                                            <div className="flex items-center gap-1.5 text-muted-foreground/60 italic font-medium text-[10px]">
                                               <div className="flex h-5 w-5 items-center justify-center rounded-md bg-accent/50 text-center">
                                                <span className="text-[10px]">—</span>
                                              </div>
                                              <span>{t('groups.detail.attendance.no_grade')}</span>
                                            </div>
                                          )}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="history">
           <div className="space-y-6">
              <Card variant="glass" className="border-none shadow-xl">
                 <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <CardTitle>{t('groups.detail.history.filters')}</CardTitle>
                      <p className="text-sm text-muted-foreground">{t('groups.detail.history.filter_desc')}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                       <Button
                        variant={teacherViewMode === 'today' ? 'default' : 'outline'}
                        className="rounded-xl font-bold h-10"
                        onClick={() => {
                          setTeacherViewMode('today');
                          setSelectedDate('');
                        }}
                      >
                        {t('groups.detail.history.recent')}
                      </Button>
                      {monthOptions.map((month) => (
                        <Button
                          key={month.key}
                          variant={teacherViewMode === 'month' && selectedMonthKey === month.key ? 'default' : 'outline'}
                          className="rounded-xl font-bold h-10"
                          onClick={() => {
                            setTeacherViewMode('month');
                            setSelectedMonthKey(month.key);
                            setSelectedDate('');
                          }}
                        >
                          {month.label}
                        </Button>
                      ))}
                    </div>
                 </CardHeader>
              </Card>

              <AttendanceHistoryMatrix
                title={t('groups.detail.history.matrix_title')}
                description={t('groups.detail.history.matrix_desc')}
                students={students}
                lessons={historyLessons}
                attendanceByLessonId={attendanceByLessonId}
                emptyLabel={t('groups.detail.history.not_found')}
              />
           </div>
        </TabsContent>

        <TabsContent value="lessons">
           <Card variant="glass" className="border-none shadow-xl overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between">
                 <CardTitle>{t('groups.detail.lessons.title')}</CardTitle>
                 <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('groups.detail.lessons.total', { count: lessons.length })}</span>
              </CardHeader>
              <CardContent className="space-y-3">
                 {lessons.length === 0 ? (
                    <div className="py-20 text-center">
                       <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                       <p className="font-bold">{t('groups.detail.lessons.empty')}</p>
                    </div>
                 ) : (
                    [...lessons].reverse().map((lesson, i) => (
                       <motion.div 
                          key={lesson.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className="flex items-center justify-between rounded-[1.5rem] border border-border/40 bg-background/40 p-5 transition-soft hover:bg-background hover:shadow-lg"
                       >
                          <div className="flex items-center gap-4">
                             <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                <Calendar className="h-6 w-6" />
                             </div>
                             <div>
                                <h4 className="font-bold tracking-tight">{lesson.topic || t('groups.detail.lessons.unspecified_topic')}</h4>
                                <p className="text-xs font-medium text-muted-foreground">{formatDate(lesson.date)}</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-2">
                             <div className="flex h-8 items-center rounded-lg bg-accent px-3 text-[10px] font-bold uppercase tracking-widest">
                                Lesson ID: {lesson.id.slice(0, 8)}
                             </div>
                             {(user?.role === 'admin' || user?.role === 'teacher') && (
                                <DropdownMenu>
                                   <DropdownMenuTrigger asChild>
                                      <button className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                                         <MoreVertical className="h-4 w-4" />
                                      </button>
                                   </DropdownMenuTrigger>
                                   <DropdownMenuContent align="end" className="w-40">
                                      <DropdownMenuItem onClick={() => {
                                         setEditingLesson(lesson);
                                         setEditLessonDate(lesson.date.slice(0, 10));
                                         setEditLessonTopic(lesson.topic || '');
                                         setIsEditLessonOpen(true);
                                      }}>
                                         <Pencil className="h-4 w-4" />
                                         Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem variant="destructive" onClick={() => {
                                         setDeletingLesson(lesson);
                                         setIsDeleteLessonOpen(true);
                                      }}>
                                         <Trash2 className="h-4 w-4" />
                                         Delete
                                      </DropdownMenuItem>
                                   </DropdownMenuContent>
                                </DropdownMenu>
                             )}
                          </div>
                       </motion.div>
                    ))
                 )}
              </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="students">
           <Card variant="glass" className="border-none shadow-xl overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between">
                 <CardTitle>{t('groups.detail.students.title')}</CardTitle>
                 <Button variant="outline" size="sm" onClick={() => setIsStudentDialogOpen(true)} className="rounded-xl h-9">
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    {t('groups.detail.students.add')}
                 </Button>
              </CardHeader>
              <CardContent>
                 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {students.length === 0 ? (
                       <div className="col-span-full py-20 text-center">
                          <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                          <p className="font-bold">{t('groups.detail.students.empty')}</p>
                       </div>
                    ) : (
                       students.map((student, i) => (
                          <motion.div 
                             key={student.id}
                             initial={{ opacity: 0, scale: 0.95 }}
                             animate={{ opacity: 1, scale: 1 }}
                             transition={{ delay: i * 0.05 }}
                             className="group relative rounded-3xl border border-border/40 bg-background/40 p-5 transition-soft hover:bg-background hover:shadow-xl"
                          >
                             <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-sm font-bold text-primary group-hover:bg-primary group-hover:text-white transition-soft">
                                   {student.full_name[0]}
                                </div>
                                <div className="min-w-0 flex-1">
                                   <h4 className="truncate font-bold tracking-tight">{student.full_name}</h4>
                                   <p className="truncate text-xs font-medium text-muted-foreground">{student.phone || t('users.dialog.phone_none')}</p>
                                </div>
                             </div>
                          </motion.div>
                       ))
                    )}
                 </div>
              </CardContent>
           </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <Dialog open={isStudentDialogOpen} onOpenChange={setIsStudentDialogOpen}>
        <DialogContent className="rounded-[2rem] border-none bg-card/80 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{t('groups.detail.dialogs.add_student_title')}</DialogTitle>
            <DialogDescription className="font-medium">
              {t('groups.detail.dialogs.add_student_desc')}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('groups.detail.overview.enrolled')}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-12 w-full justify-between rounded-2xl border-border/60 bg-background/50 text-left font-bold"
                  >
                    {selectedStudentIds.length > 0
                      ? t('groups.detail.students.selected', { count: selectedStudentIds.length })
                      : t('users.search_placeholder')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0 rounded-3xl border-border/40 bg-card/95 backdrop-blur-xl" align="start">
                   <div className="p-3 border-b border-border/40">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input 
                          placeholder={t('users.search_placeholder')} 
                          className="h-10 rounded-xl pl-9 bg-background/50 border-border/40"
                          id="student-search"
                          onChange={(e) => {
                             // Internal search filter for popover content
                             const term = e.target.value.toLowerCase();
                             const items = document.querySelectorAll('.student-item');
                             items.forEach((item: any) => {
                               const text = item.innerText.toLowerCase();
                               item.style.display = text.includes(term) ? 'flex' : 'none';
                             });
                          }}
                        />
                      </div>
                   </div>
                   <ScrollArea className="h-[250px] p-2">
                      <div className="space-y-1">
                        {availableStudents.length === 0 ? (
                          <p className="text-center py-8 text-xs text-muted-foreground font-medium">{t('common.not_found')}</p>
                        ) : (
                          availableStudents.map((student) => (
                            <div 
                              key={student.id} 
                              className="student-item flex items-center gap-3 space-x-2 rounded-xl px-3 py-2.5 transition-soft hover:bg-primary/5 cursor-pointer"
                              onClick={() => {
                                 const current = [...selectedStudentIds];
                                 const index = current.indexOf(student.id);
                                 if (index > -1) {
                                    current.splice(index, 1);
                                 } else {
                                    current.push(student.id);
                                 }
                                 setSelectedStudentIds(current);
                              }}
                            >
                               <Checkbox 
                                  checked={selectedStudentIds.includes(student.id)}
                                  onCheckedChange={() => {}} // Handled by div onClick for larger tap area
                                  className="h-5 w-5 rounded-lg border-primary/30 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                               />
                               <div className="flex flex-col">
                                  <span className="text-sm font-bold tracking-tight">{student.full_name}</span>
                                  <span className="text-[10px] text-muted-foreground">{student.phone || t('users.dialog.phone_none')}</span>
                               </div>
                            </div>
                          ))
                        )}
                      </div>
                   </ScrollArea>
                   {selectedStudentIds.length > 0 && (
                      <div className="p-3 border-t border-border/40 flex items-center justify-between bg-primary/5 rounded-b-3xl">
                         <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                            {t('groups.detail.students.selected', { count: selectedStudentIds.length })}
                         </span>
                         <Button 
                           variant="ghost" 
                           size="sm" 
                           className="h-7 text-[10px] font-bold uppercase hover:bg-danger/10 hover:text-danger rounded-lg"
                           onClick={() => setSelectedStudentIds([])}
                         >
                            {t('common.clear')}
                         </Button>
                      </div>
                   )}
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <DialogFooter>
            <Button 
               disabled={selectedStudentIds.length === 0 || addStudentMutation.isPending}
               onClick={() => addStudentMutation.mutate(selectedStudentIds)}
               className="w-full rounded-2xl h-12 primary-gradient shadow-lg"
            >
              {addStudentMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isLessonDialogOpen} onOpenChange={setIsLessonDialogOpen}>
        <DialogContent className="rounded-[2rem] border-none bg-card/80 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{t('groups.detail.dialogs.create_lesson_title')}</DialogTitle>
            <DialogDescription className="font-medium">
              {t('groups.detail.dialogs.create_lesson_desc')}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            <div className="grid gap-2">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground" htmlFor="lesson_date">Date</Label>
              <Input
                id="lesson_date"
                type="date"
                value={lessonDate}
                onChange={(e) => setLessonDate(e.target.value)}
                className="h-12 rounded-2xl border-border/60 bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground" htmlFor="lesson_topic">{t('groups.detail.attendance.grade_topic')}</Label>
              <Input
                id="lesson_topic"
                value={lessonTopic}
                onChange={(e) => setLessonTopic(e.target.value)}
                placeholder={t('groups.detail.lessons.topic_placeholder')}
                className="h-12 rounded-2xl border-border/60 bg-background/50"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              disabled={!lessonDate || !lessonTopic || createLessonMutation.isPending}
              onClick={() => createLessonMutation.mutate()}
              className="w-full rounded-2xl h-12 primary-gradient shadow-lg"
            >
              {createLessonMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('common.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Lesson Dialog */}
      <Dialog open={isEditLessonOpen} onOpenChange={setIsEditLessonOpen}>
        <DialogContent className="rounded-[2rem] border-none bg-card/80 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{t('groups.detail.dialogs.edit_lesson_title')}</DialogTitle>
            <DialogDescription className="font-medium">
              {t('groups.detail.dialogs.create_lesson_desc')}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            <div className="grid gap-2">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground" htmlFor="edit_lesson_date">Date</Label>
              <Input
                id="edit_lesson_date"
                type="date"
                value={editLessonDate}
                onChange={(e) => setEditLessonDate(e.target.value)}
                className="h-12 rounded-2xl border-border/60 bg-background/50"
              />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground" htmlFor="edit_lesson_topic">{t('groups.detail.attendance.grade_topic')}</Label>
              <Input
                id="edit_lesson_topic"
                value={editLessonTopic}
                onChange={(e) => setEditLessonTopic(e.target.value)}
                placeholder="What will be taught?"
                className="h-12 rounded-2xl border-border/60 bg-background/50"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditLessonOpen(false)} className="rounded-2xl">
              {t('common.cancel')}
            </Button>
            <Button
              disabled={!editLessonDate || !editLessonTopic || updateLessonMutation.isPending}
              onClick={() => {
                if (!editingLesson) return;
                updateLessonMutation.mutate({
                  id: editingLesson.id,
                  data: { date: editLessonDate, topic: editLessonTopic },
                });
              }}
              className="rounded-2xl primary-gradient shadow-lg"
            >
              {updateLessonMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Lesson Confirmation */}
      <AlertDialog open={isDeleteLessonOpen} onOpenChange={setIsDeleteLessonOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('groups.detail.dialogs.delete_lesson_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('groups.detail.dialogs.delete_lesson_desc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!deletingLesson) return;
                deleteLessonMutation.mutate(deletingLesson.id);
              }}
            >
              {deleteLessonMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

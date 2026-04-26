import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { CalendarDays, GraduationCap, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { AttendanceHistoryMatrix } from '../../components/ui/AttendanceHistoryMatrix';
import { attendanceService } from '../../../lib/services/attendance.service';
import { groupsService } from '../../../lib/services/groups.service';
import { lessonsService } from '../../../lib/services/lessons.service';
import { useAuthStore } from '../../../stores/authStore';
import { useTranslation } from 'react-i18next';
import type { Attendance, Lesson } from '../../../types';

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildAttendanceLookup(lessons: Lesson[], entries: Attendance[][]) {
  return lessons.reduce<Record<string, Record<string, Attendance | undefined>>>((acc, lesson, index) => {
    acc[lesson.id] = (entries[index] ?? []).reduce<Record<string, Attendance | undefined>>(
      (lessonMap, item) => {
        lessonMap[item.student_id] = item;
        return lessonMap;
      },
      {}
    );
    return acc;
  }, {});
}

export function AttendancePage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));

  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ['attendance-groups'],
    enabled: user?.role === 'admin',
    queryFn: async () => {
      const allGroups = await groupsService.getAll();
      const students = await Promise.all(
        allGroups.map((group) => groupsService.getStudents(group.id).catch(() => []))
      );

      return allGroups.map((group, index) => ({
        ...group,
        student_count: students[index].length,
      }));
    },
  });

  useEffect(() => {
    if (!selectedGroupId && groups.length > 0) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroupId]);

  const { data: attendanceReport, isLoading: reportLoading } = useQuery({
    queryKey: ['attendance-report', selectedGroupId],
    enabled: user?.role === 'admin' && !!selectedGroupId,
    queryFn: async () => {
      const [students, lessons] = await Promise.all([
        groupsService.getStudents(selectedGroupId),
        lessonsService.getAll({ group_id: selectedGroupId }),
      ]);

      const lessonList = Array.isArray(lessons) ? lessons : lessons?.items || [];
      const sortedLessons = [...lessonList].sort(
        (left, right) => new Date(left.date).getTime() - new Date(right.date).getTime()
      );

      const attendanceEntries = await Promise.all(
        sortedLessons.map((lesson) => attendanceService.getByLesson(lesson.id, lesson).catch(() => []))
      );

      return {
        students,
        lessons: sortedLessons,
        attendanceByLessonId: buildAttendanceLookup(sortedLessons, attendanceEntries),
      };
    },
  });

  const selectedGroup = groups.find((group) => group.id === selectedGroupId);

  const filteredLessons = useMemo(() => {
    if (!attendanceReport) return [];
    if (selectedMonth === 'all') return attendanceReport.lessons;

    return attendanceReport.lessons.filter((lesson) => {
      const current = new Date(lesson.date);
      return (
        String(current.getFullYear()) === selectedYear &&
        String(current.getMonth() + 1) === selectedMonth
      );
    });
  }, [attendanceReport, selectedMonth, selectedYear]);

  const yearOptions = useMemo(() => {
    const startYear = selectedGroup?.start_date
      ? new Date(selectedGroup.start_date).getFullYear()
      : new Date().getFullYear();
    const currentYear = new Date().getFullYear();
    const years: string[] = [];

    for (let year = currentYear; year >= startYear; year -= 1) {
      years.push(String(year));
    }

    return years;
  }, [selectedGroup?.start_date]);

  if (user?.role !== 'admin') {
    return (
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-semibold tracking-tight">{t('attendance.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('attendance.desc_teacher')}
          </p>
        </motion.div>

        <Card>
          <CardContent className="flex flex-col items-start gap-4 p-6">
            <p className="text-sm text-muted-foreground">
              {t('attendance.teacher_hint')}
            </p>
            <Link to="/groups">
              <Button size="sm">{t('attendance.open_groups')}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('attendance.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('attendance.desc_admin')}
          </p>
        </div>
      </motion.div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-4.5 w-4.5" />
            {t('attendance.groups_card')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {groupsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : groups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
              {t('common.not_found')}
            </div>
          ) : (
            <div className="max-w-md">
              <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('attendance.select_group')} />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      <div className="flex flex-col py-1">
                        <span className="font-medium text-sm">{group.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {t('groups.students_count', { count: group.student_count ?? 0 })} / {group.schedule || t('groups.no_schedule')}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-4.5 w-4.5" />
                {t('attendance.month_filter')}
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('attendance.month_desc')}
              </p>
            </div>
            <Button 
              variant={selectedMonth === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedMonth('all')}
              className="rounded-xl px-6"
            >
              {t('attendance.show_all')}
            </Button>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-1.5">
              {monthNames.map((month, index) => {
                const value = String(index + 1);
                const active = selectedMonth === value;
                return (
                  <Button
                    key={month}
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedMonth(value)}
                  >
                    {t(`months.${month}`)}
                  </Button>
                );
              })}
            </div>

            {selectedMonth !== 'all' && (
              <div className="max-w-xs">
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('attendance.select_year')} />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {reportLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <AttendanceHistoryMatrix
          title={selectedGroup ? t('attendance.matrix.title', { name: selectedGroup.name }) : t('attendance.matrix.title', { name: '' })}
          description={t('attendance.matrix.desc')}
          students={attendanceReport?.students ?? []}
          lessons={filteredLessons}
          attendanceByLessonId={attendanceReport?.attendanceByLessonId ?? {}}
          emptyLabel={t('attendance.matrix.empty')}
        />
      )}
    </div>
  );
}

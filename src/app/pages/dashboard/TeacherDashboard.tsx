import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import {
  Calendar,
  Clock,
  GraduationCap,
  Loader2,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { groupsService } from '../../../lib/services/groups.service';
import { lessonsService } from '../../../lib/services/lessons.service';
import { formatDate } from '../../../lib/utils';
import { useAuthStore } from '../../../stores/authStore';
import { useTranslation } from 'react-i18next';

const StatCard = ({
  title,
  value,
  icon: Icon,
  index,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  index: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
  >
    <Card variant="elevated" className="group overflow-hidden">
      <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-primary to-success opacity-0 transition-soft group-hover:opacity-100" />
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">{title}</p>
            <h3 className="text-2xl font-bold tracking-tight text-gradient">{value}</h3>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-soft group-hover:scale-110 group-hover:bg-primary group-hover:text-white group-hover:shadow-lg group-hover:shadow-primary/30">
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

function isSameDay(a: string, b: Date) {
  const left = new Date(a);
  return (
    left.getFullYear() === b.getFullYear() &&
    left.getMonth() === b.getMonth() &&
    left.getDate() === b.getDate()
  );
}

export function TeacherDashboard() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-dashboard', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const groups = (await groupsService.getAll()).filter((group) => group.teacher_id === user?.id);

      const [studentLists, lessonLists] = await Promise.all([
        Promise.all(groups.map((group) => groupsService.getStudents(group.id))),
        Promise.all(groups.map((group) => lessonsService.getAll({ group_id: group.id }))),
      ]);

      const groupsWithCounts = groups.map((group, index) => ({
        ...group,
        student_count: studentLists[index].length,
      }));

      const allLessons = lessonLists
        .map((list) => (Array.isArray(list) ? list : list.items || []))
        .flat()
        .map((lesson) => ({
          ...lesson,
          group: groupsWithCounts.find((group) => group.id === lesson.group_id),
        }))
        .sort((left, right) => new Date(left.date).getTime() - new Date(right.date).getTime());

      const today = new Date();
      const todayLessons = allLessons.filter((lesson) => isSameDay(lesson.date, today));
      const totalStudents = studentLists.reduce((sum, students) => sum + students.length, 0);

      return {
        groups: groupsWithCounts,
        lessons: allLessons,
        todayLessons,
        totalStudents,
      };
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const groups = data?.groups ?? [];
  const todayLessons = data?.todayLessons ?? [];

  return (
    <div className="space-y-8">
      <motion.div 
        initial={{ opacity: 0, x: -20 }} 
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-gradient">{t('dashboard.teacher.title')}</h1>
        <p className="mt-1 text-sm font-medium text-muted-foreground">
          {t('dashboard.teacher.subtitle')}
        </p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-3">
        <StatCard title={t('dashboard.teacher.stats.groups')} value={groups.length} icon={GraduationCap} index={0} />
        <StatCard title={t('dashboard.teacher.stats.students')} value={data?.totalStudents ?? 0} icon={Users} index={1} />
        <StatCard title={t('dashboard.teacher.stats.today_lessons')} value={todayLessons.length} icon={Calendar} index={2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Lessons Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          <Card variant="glass" className="overflow-hidden border-none shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-8">
              <div>
                <CardTitle>{t('dashboard.teacher.schedule.title')}</CardTitle>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">
                  {t('dashboard.teacher.schedule.subtitle')}
                </p>
              </div>
              <Link to="/groups">
                <Button variant="outline" size="sm" className="rounded-xl">Open Groups</Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {todayLessons.length === 0 ? (
                <div className="rounded-3xl border-2 border-dashed border-border/40 p-12 text-center">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/20 text-muted-foreground/40">
                    <Calendar className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-muted-foreground/60">
                    {t('dashboard.teacher.schedule.empty')}
                  </p>
                </div>
              ) : (
                todayLessons.map((lesson, index) => (
                  <motion.div
                    key={lesson.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    className="group relative flex flex-col gap-4 rounded-3xl border border-border/40 bg-background/40 p-5 transition-soft hover:bg-background hover:shadow-lg md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-soft">
                        <Clock className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-bold tracking-tight text-foreground">{lesson.topic || t('groups.detail.lessons.unspecified_topic')}</p>
                        <p className="text-xs font-bold text-muted-foreground">
                          {lesson.group?.name ?? t('common.group')} • {formatDate(lesson.date)}
                        </p>
                      </div>
                    </div>
                    <Link to={`/groups/${lesson.group_id}`} className="shrink-0">
                      <Button size="sm" className="w-full md:w-auto rounded-xl">{t('dashboard.teacher.schedule.attendance')}</Button>
                    </Link>
                  </motion.div>
                ))
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* My Groups Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <Card variant="glass" className="overflow-hidden border-none shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-8">
              <div>
                <CardTitle>{t('dashboard.teacher.groups.title')}</CardTitle>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">
                  {t('dashboard.teacher.groups.subtitle')}
                </p>
              </div>
              <Link to="/groups" className="text-xs font-bold uppercase tracking-widest text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {groups.length === 0 ? (
                <div className="rounded-3xl border-2 border-dashed border-border/40 p-12 text-center text-sm font-bold text-muted-foreground/60">
                  {t('dashboard.teacher.groups.empty')}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {groups.map((group, index) => (
                    <Link key={group.id} to={`/groups/${group.id}`}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.6 + index * 0.08 }}
                        className="group relative h-full rounded-3xl border border-border/40 bg-background/40 p-5 transition-soft hover:bg-background hover:scale-[1.02] hover:shadow-2xl hover:shadow-primary/5 hover:border-primary/30"
                      >
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-soft group-hover:bg-primary group-hover:text-white">
                          <GraduationCap className="h-5 w-5" />
                        </div>
                        <p className="font-bold tracking-tight text-foreground">{group.name}</p>
                        <div className="mt-2 space-y-1">
                          <p className="text-xs font-bold text-muted-foreground/70 flex items-center gap-1.5">
                            <Users className="h-3 w-3" />
                            {t('groups.students_count', { count: group.student_count ?? 0 })}
                          </p>
                          <p className="text-xs font-bold text-muted-foreground/70 flex items-center gap-1.5">
                            <Calendar className="h-3 w-3" />
                            {group.schedule || 'No schedule'}
                          </p>
                        </div>
                      </motion.div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

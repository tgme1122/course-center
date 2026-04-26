import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { dashboardService } from '../../../lib/services/dashboard.service';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { GraduationCap, Calendar, TrendingUp, DollarSign, Loader2, Clock, AlertCircle } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

const StatCard = ({
  title,
  value,
  icon: Icon,
  index,
  subtitle,
  accent = false,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  index: number;
  subtitle?: string;
  accent?: boolean;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
    >
      <Card variant="elevated" className="group overflow-hidden">
        <div className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r opacity-0 transition-soft group-hover:opacity-100 ${accent ? 'from-danger to-warning' : 'from-primary to-success'}`} />
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">{title}</p>
              <h3 className="text-2xl font-bold tracking-tight text-gradient">{value}</h3>
              {subtitle && <p className="text-[11px] font-bold text-muted-foreground/50">{subtitle}</p>}
            </div>
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-soft group-hover:scale-110 group-hover:shadow-lg ${accent ? 'bg-danger/10 text-danger group-hover:bg-danger group-hover:text-white group-hover:shadow-danger/30' : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white group-hover:shadow-primary/30'}`}>
              <Icon className="h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export function StudentDashboard() {
  const { t, i18n } = useTranslation();
  const { data: stats, isLoading } = useQuery({
    queryKey: ['student-stats'],
    queryFn: dashboardService.getStudentStats,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const myGroups = stats?.my_groups || [];
  const nextLesson = stats?.next_lesson;
  const recentPayments = (stats?.payments || []).slice(0, 4);

  const getTimeRemaining = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    const diff = new Date(dateStr).getTime() - new Date().getTime();
    if (diff <= 0) return 'Just now';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) return `${Math.floor(hours / 24)}d`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-gradient">{t('dashboard.student.title')}</h1>
        <p className="mt-1 text-sm font-medium text-muted-foreground">{t('dashboard.student.subtitle')}</p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t('dashboard.student.stats.my_groups')}
          value={myGroups.length}
          icon={GraduationCap}
          index={0}
        />
        <StatCard
          title={t('dashboard.student.stats.attendance_rate')}
          value={`${stats?.attendance_rate ?? 0}%`}
          icon={TrendingUp}
          index={1}
          subtitle={t('dashboard.student.stats.this_month')}
        />
        <StatCard
          title={t('dashboard.student.stats.next_lesson')}
          value={nextLesson ? getTimeRemaining(nextLesson.date) : 'N/A'}
          icon={Clock}
          index={2}
          subtitle={nextLesson?.topic || t('dashboard.student.stats.no_upcoming')}
        />
        <StatCard
          title={t('dashboard.student.stats.debt_label')}
          value={formatCurrency(stats?.total_debt ?? 0)}
          icon={DollarSign}
          index={3}
          accent={!!(stats?.total_debt && stats.total_debt > 0)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Next Lesson Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          <Card className="overflow-hidden border-none bg-primary/5 dark:bg-primary/10 premium-shadow h-full">
            <div className="absolute top-0 left-0 h-full w-1.5 bg-primary" />
            <CardContent className="p-8">
              <div className="flex items-start gap-6">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/20 text-primary shadow-lg shadow-primary/10">
                  <Calendar className="h-7 w-7" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-primary">{t('dashboard.student.next_lesson.title')}</p>
                  <h3 className="mt-1 text-2xl font-bold tracking-tight text-gradient">
                    {nextLesson?.topic || t('dashboard.student.next_lesson.subtitle')}
                  </h3>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2 rounded-xl bg-background/50 px-3 py-1.5 text-xs font-bold text-foreground">
                      <GraduationCap className="h-3.5 w-3.5 text-primary" />
                      {myGroups.find(g => g.id === nextLesson?.group_id)?.name || t('common.group')}
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-background/50 px-3 py-1.5 text-xs font-bold text-foreground">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      {nextLesson ? new Date(nextLesson.date).toLocaleString('en-US', { 
                        weekday: 'short', 
                        hour: 'numeric', 
                        minute: '2-digit' 
                      }) : t('dashboard.student.next_lesson.not_scheduled')}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* My Groups List */}
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.5, duration: 0.5 }}
        >
          <Card variant="glass" className="border-none shadow-xl overflow-hidden h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-8">
              <div>
                <CardTitle>{t('dashboard.student.groups.title')}</CardTitle>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">{t('dashboard.student.groups.subtitle')}</p>
              </div>
              <Link to="/groups" className="text-xs font-bold uppercase tracking-widest text-primary hover:underline">
                {t('dashboard.student.groups.view_all')}
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {myGroups.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">{t('dashboard.student.groups.empty')}</p>
                ) : (
                  myGroups.map((group, i) => (
                    <motion.div
                      key={group.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                      className="flex items-center gap-4 rounded-3xl border border-border/40 bg-background/40 p-4 transition-soft hover:bg-background hover:shadow-lg hover:scale-[1.01]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold tracking-tight">{group.name}</h4>
                        <p className="text-xs font-medium text-muted-foreground">{group.schedule}</p>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recent Payments Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        <Card variant="glass" className="border-none shadow-xl overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-8">
            <div>
              <CardTitle>{t('dashboard.student.payments.title')}</CardTitle>
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">{t('dashboard.student.payments.subtitle')}</p>
            </div>
            <Link to="/payments" className="text-xs font-bold uppercase tracking-widest text-primary hover:underline">
              {t('dashboard.student.payments.history')}
            </Link>
          </CardHeader>
          <CardContent>
            {recentPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center bg-background/20 rounded-3xl">{t('dashboard.student.payments.empty')}</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {recentPayments.map((payment, i) => (
                  <motion.div
                    key={payment.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + i * 0.1 }}
                    className="flex items-center justify-between rounded-3xl border border-border/40 bg-background/40 p-5 transition-soft hover:bg-background"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/10 text-success">
                        <DollarSign className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold tracking-tight">
                          {myGroups.find(g => g.id === payment.group_id)?.name || 'Tuition Fee'}
                        </h4>
                        <p className="text-xs font-medium text-muted-foreground">{formatDate(payment.created_at)}</p>
                      </div>
                    </div>
                    <div className="text-lg font-bold text-success">
                      {formatCurrency(payment.amount)}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

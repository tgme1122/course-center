import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { dashboardService } from '../../../lib/services/dashboard.service';
import { formatCurrency } from '../../../lib/utils';
import { Users, GraduationCap, DollarSign, TrendingUp, Loader2 } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../../stores/authStore';
import { SuperAdminDashboard } from './SuperAdminDashboard';

const StatCard = ({
  title,
  value,
  icon: Icon,
  index,
  trend = '+12.5%',
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  index: number;
  trend?: string;
}) => {
  return (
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
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-success bg-success/10 w-fit px-2 py-0.5 rounded-full">
                <span>{trend}</span>
                <TrendingUp className="h-3 w-3" />
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-soft group-hover:scale-110 group-hover:bg-primary group-hover:text-white group-hover:shadow-lg group-hover:shadow-primary/30">
              <Icon className="h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export function AdminDashboard() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  
  if (user?.role === 'super_admin') {
    return <SuperAdminDashboard />;
  }

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: dashboardService.getAdminStats,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const revenueData = stats?.revenue_chart || [];
  const attendanceRate = stats?.attendance_rate || 0;
  
  // Weekly attendance data (mocked until backend provides history)
  const attendanceData = [
    { day: 'Mon', rate: attendanceRate - 2 },
    { day: 'Tue', rate: attendanceRate + 1 },
    { day: 'Wed', rate: attendanceRate },
    { day: 'Thu', rate: attendanceRate - 1 },
    { day: 'Fri', rate: attendanceRate + 2 },
    { day: 'Sat', rate: Math.max(0, attendanceRate - 10) },
  ];

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-gradient">{t('dashboard.title')}</h1>
        <p className="mt-1 text-sm font-medium text-muted-foreground">{t('dashboard.welcome_admin')}</p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t('dashboard.stats.total_students')}
          value={stats?.total_students ?? 0}
          icon={Users}
          index={0}
          trend={`+ ${t('dashboard.stats.students_trend')}`}
        />
        <StatCard
          title={t('dashboard.stats.total_teachers')}
          value={stats?.total_teachers ?? 0}
          icon={GraduationCap}
          index={1}
          trend={`+ ${t('dashboard.stats.teachers_trend')}`}
        />
        <StatCard
          title={t('dashboard.stats.active_groups')}
          value={stats?.active_groups ?? 0}
          icon={TrendingUp}
          index={2}
          trend={t('dashboard.stats.groups_trend')}
        />
        <StatCard
          title={t('dashboard.stats.monthly_revenue')}
          value={formatCurrency(stats?.monthly_revenue ?? 0)}
          icon={DollarSign}
          index={3}
          trend={t('dashboard.stats.revenue_trend')}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          <Card variant="glass" className="overflow-hidden border-none shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-8">
              <div>
                <CardTitle>{t('dashboard.charts.revenue_title')}</CardTitle>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">{t('dashboard.charts.revenue_desc')}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 p-2.5 text-primary">
                <TrendingUp className="h-full w-full" />
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontWeight: 600 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontWeight: 600 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '16px',
                      boxShadow: '0 10px 25px -10px rgba(0,0,0,0.1)',
                    }}
                    formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="var(--primary)"
                    strokeWidth={3}
                    dot={{ fill: 'var(--primary)', r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <Card variant="glass" className="overflow-hidden border-none shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-8">
              <div>
                <CardTitle>{t('dashboard.charts.attendance_title')}</CardTitle>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">{t('dashboard.charts.attendance_desc')}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-success/10 p-2.5 text-success">
                <Users className="h-full w-full" />
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={attendanceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontWeight: 600 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontWeight: 600 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--primary)', opacity: 0.05 }}
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '16px',
                      boxShadow: '0 10px 25px -10px rgba(0,0,0,0.1)',
                    }}
                    formatter={(value: number) => [`${value}%`, 'Attendance']}
                  />
                  <Bar dataKey="rate" fill="url(#barGradient)" radius={[8, 8, 0, 0]} />
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" />
                      <stop offset="100%" stopColor="var(--success)" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions Integration */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        <Card variant="glass" className="border-none shadow-xl overflow-hidden">
          <CardHeader>
            <CardTitle>{t('dashboard.actions.title')}</CardTitle>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">{t('dashboard.actions.desc')}</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: t('dashboard.actions.users'), href: '/users', icon: Users, color: 'text-primary bg-primary/10' },
                { label: t('dashboard.actions.groups'), href: '/groups', icon: GraduationCap, color: 'text-success bg-success/10' },
                { label: t('dashboard.actions.payments'), href: '/payments', icon: DollarSign, color: 'text-warning bg-warning/10' },
                { label: t('dashboard.actions.subjects'), href: '/subjects', icon: TrendingUp, color: 'text-danger bg-danger/10' },
              ].map((action, i) => (
                <Link
                  key={i}
                  to={action.href}
                  className="group relative flex flex-col items-center justify-center rounded-3xl border border-border/40 bg-background/40 p-6 text-center transition-soft hover:bg-background hover:scale-[1.02] hover:shadow-2xl hover:shadow-primary/5 hover:border-primary/30"
                >
                  <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${action.color} transition-soft group-hover:scale-110 group-hover:shadow-lg`}>
                    <action.icon className="h-7 w-7" />
                  </div>
                  <span className="text-sm font-bold tracking-tight">{action.label}</span>
                  <div className="absolute top-4 right-4 h-2 w-2 rounded-full bg-primary opacity-0 transition-soft group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

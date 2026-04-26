import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { dashboardService } from '../../../lib/services/dashboard.service';
import { formatCurrency } from '../../../lib/utils';
import { Building2, Users, CreditCard, TrendingUp, Loader2, ArrowUpRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useTranslation } from 'react-i18next';

const StatCard = ({
  title,
  value,
  icon: Icon,
  index,
  color,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  index: number;
  color: string;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
    >
      <Card variant="elevated" className="group relative overflow-hidden border-none shadow-lg">
        <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-[0.03] transition-soft group-hover:opacity-[0.07]`} />
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">{title}</p>
              <h3 className="text-3xl font-bold tracking-tight text-gradient">{value}</h3>
            </div>
            <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-background shadow-inner transition-soft group-hover:scale-110 group-hover:shadow-xl`}>
              <Icon className={`h-7 w-7 ${color.split(' ')[0].replace('from-', 'text-')}`} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export function SuperAdminDashboard() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useQuery({
    queryKey: ['super-admin-stats'],
    queryFn: dashboardService.getSuperAdminStats,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const performanceData = stats?.centers_performance || [];

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-bold tracking-tight text-gradient">Super Admin Panel</h1>
        <p className="mt-1 text-sm font-medium text-muted-foreground">Global overview of all educational centers.</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Total Centers"
          value={stats?.total_centers ?? 0}
          icon={Building2}
          index={0}
          color="from-primary to-primary/50"
        />
        <StatCard
          title="Global Students"
          value={stats?.total_students ?? 0}
          icon={Users}
          index={1}
          color="from-success to-success/50"
        />
        <StatCard
          title="Total Global Revenue"
          value={formatCurrency(stats?.total_revenue ?? 0)}
          icon={CreditCard}
          index={2}
          color="from-warning to-warning/50"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card variant="glass" className="lg:col-span-2 overflow-hidden border-none shadow-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-8">
            <div>
              <CardTitle>Centers Performance</CardTitle>
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">Revenue distribution by center</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-primary/10 p-2.5 text-primary">
              <TrendingUp className="h-full w-full" />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.3} />
                <XAxis 
                  dataKey="name" 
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
                    borderRadius: '20px',
                    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                />
                <Bar dataKey="revenue" radius={[10, 10, 0, 0]}>
                  {performanceData.map((_entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={`hsl(var(--primary) / ${1 - index * 0.1})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card variant="glass" className="overflow-hidden border-none shadow-2xl">
          <CardHeader>
            <CardTitle>Top Centers</CardTitle>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">By student enrollment</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {performanceData.sort((a: any, b: any) => b.students - a.students).slice(0, 5).map((center: any, i: number) => (
              <div key={i} className="flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent font-bold text-muted-foreground transition-soft group-hover:bg-primary group-hover:text-white">
                    {i + 1}
                  </div>
                  <div>
                    <p className="font-bold tracking-tight">{center.name}</p>
                    <p className="text-xs text-muted-foreground font-medium">{center.students} students</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-soft group-hover:opacity-100 group-hover:text-primary" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

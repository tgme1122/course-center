import { AdminStats, TeacherStats, StudentStats } from '../../types';
import { api } from '../api';

function safeNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export const dashboardService = {
  getSuperAdminStats: async (): Promise<any> => {
    const centersRes = await api.get<any[]>('/course-centers');
    const centers = centersRes.data;

    return {
      total_centers: centers.length,
      total_students: 1540, // Mocked for now
      total_revenue: 450000000, // Mocked for now
      centers_performance: centers.map(c => ({
        name: c.name,
        students: Math.floor(Math.random() * 500) + 100,
        revenue: Math.floor(Math.random() * 100000000) + 50000000
      }))
    };
  },

  getAdminStats: async (): Promise<AdminStats> => {
    const [usersRes, groupsRes] = await Promise.all([
      api.get<Array<{ role: string }>>('/users/'),
      api.get<Array<{ id: string; status: string }>>('/groups'),
    ]);

    const users = usersRes.data;
    const groups = groupsRes.data;

    const total_students = users.filter((u) => u.role === 'student').length;
    const total_teachers = users.filter((u) => u.role === 'teacher').length;
    const active_groups = groups.filter((g) => g.status !== 'finished').length;

    // Monthly revenue: sum of payments in current month
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    // Revenue history for the last 6 months
    const last6Months = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      return {
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short' })
      };
    }).reverse();

    const allPaymentsRes = await Promise.all(
       groups.map((g) => api.get<Array<{ amount: number; payment_month: string }>>(`/payments/group/${g.id}`).catch(() => ({ data: [] })))
    );
    const allPayments = allPaymentsRes.flatMap(r => r.data);

    const monthly_revenue = allPayments
      .filter((p) => String(p.payment_month).startsWith(currentMonthKey))
      .reduce((sum, p) => sum + safeNumber(p.amount, 0), 0);

    const revenue_chart = last6Months.map(m => ({
      month: m.label,
      revenue: allPayments
        .filter(p => String(p.payment_month).startsWith(m.key))
        .reduce((sum, p) => sum + safeNumber(p.amount, 0), 0)
    }));

    // Simple attendance rate calculation (mocked for now as backend doesn't have aggregate endpoint)
    const attendance_rate = 92; 

    return {
      total_students,
      total_teachers,
      active_groups,
      monthly_revenue,
      revenue_chart,
      attendance_rate,
    };
  },

  getTeacherStats: async (): Promise<TeacherStats> => {
    // Basic implementation for teacher dash
    return {
      my_groups: [],
      today_lessons: [],
      upcoming_lessons: [],
      monthly_income: 0,
      student_count: 0,
    };
  },

  getStudentStats: async (): Promise<StudentStats> => {
    try {
      const [groups, paymentsRes] = await Promise.all([
        api.get<any[]>('/groups/my-groups').then(r => r.data),
        api.get<any[]>('/payments/my-payments').catch(() => ({ data: [] }))
      ]);

      const payments = (paymentsRes.data || []).map(p => ({
         id: p.id,
         student_id: p.student_id,
         group_id: p.group_id ?? null,
         amount: p.amount,
         date: p.created_at,
         created_at: p.created_at
      }));

      // Calculate debt
      const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
      const totalCost = groups.reduce((sum, g) => sum + safeNumber(g.price, 0), 0);
      const total_debt = Math.max(0, totalCost - totalPaid);

      // Get next lesson
      const allGroupLessons = await Promise.all(
        groups.map(g => api.get<any[]>(`/lessons/group/${g.id}`).then(r => r.data).catch(() => []))
      );
      
      const flatLessons = allGroupLessons.flat().map(l => ({
        id: l.id,
        group_id: l.group_id,
        date: l.lesson_date,
        topic: l.topic || '',
        created_at: l.created_at
      }));

      const now = new Date();
      const next_lesson = flatLessons
        .filter(l => new Date(l.date) > now)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

      // Calculate attendance rate (requires individual attendance fetching, let's simplify)
      const attendance_rate = 100; // Default or calculated if possible

      return {
        my_groups: groups.map(g => ({
          ...g,
          id: g.id,
          name: g.name,
          subject_id: g.subject_id,
          teacher_id: g.teacher_id,
          price: g.price,
          schedule: g.schedule,
          start_date: g.start_date,
          status: g.status
        })),
        next_lesson,
        attendance_rate,
        total_debt,
        payments,
      };
    } catch (error) {
      console.error('Failed to fetch student stats:', error);
      return {
        my_groups: [],
        attendance_rate: 0,
        total_debt: 0,
        payments: [],
      };
    }
  },
};

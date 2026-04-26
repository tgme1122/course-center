import { api } from '../api';
import { Payment, CreatePaymentData, Group, User } from '../../types';

type BackendPayment = {
  id: string;
  student_id: string;
  group_id?: string | null;
  amount: number;
  payment_month: string;
  type: string;
  created_at: string;
  student_name?: string | null;
  group_name?: string | null;
};

function monthToDate(month: string): string {
  // Backend stores `payment_month` (string). Try to map to a stable ISO date for UI formatting.
  // Accepts "YYYY-MM" or any string; fallback to today.
  const trimmed = String(month || '').trim();
  const m = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (!m) return new Date().toISOString();
  const [_, y, mm] = m;
  return new Date(`${y}-${mm}-01T00:00:00.000Z`).toISOString();
}

function mapBackendPaymentToPayment(p: BackendPayment): Payment {
  const student: User | undefined = p.student_name
    ? {
        id: p.student_id,
        full_name: p.student_name,
        phone: '',
        role: 'student',
        status: 'active',
        created_at: '',
      }
    : undefined;

  const group: Group | undefined = p.group_id && p.group_name
    ? {
        id: p.group_id,
        name: p.group_name,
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
    id: p.id,
    student_id: p.student_id,
    group_id: p.group_id ?? null,
    amount: p.amount,
    date: monthToDate(p.payment_month),
    created_at: p.created_at,
    student,
    group,
  };
}

export const paymentsService = {
  getAll: async (params?: { 
    student_id?: string; 
    group_id?: string;
    page?: number;
    limit?: number;
  }): Promise<{ total: number; items: Payment[] }> => {
    const userStr = localStorage.getItem('auth_user');
    const user = userStr ? (JSON.parse(userStr) as { role?: string }) : null;

    if (user?.role === 'student') {
      const { data } = await api.get<BackendPayment[]>('/payments/my-payments');
      const items = data.map(mapBackendPaymentToPayment);
      return { total: items.length, items };
    }

    // Global admin list or teacher group list
    if (params?.group_id) {
        const { data } = await api.get<BackendPayment[]>(`/payments/group/${params.group_id}`);
        const items = data.map(mapBackendPaymentToPayment);
        return { total: items.length, items };
    }

    const limit = params?.limit ?? 15;
    const skip = ((params?.page ?? 1) - 1) * limit;

    const { data } = await api.get<{ total: number; items: BackendPayment[] }>('/payments', { 
      params: { skip, limit } 
    });
    
    return {
      total: data.total,
      items: data.items.map(mapBackendPaymentToPayment)
    };
  },

  getById: async (id: string): Promise<Payment> => {
    const response = await paymentsService.getAll();
    const found = response.items.find((p: Payment) => p.id === id);
    if (!found) throw new Error('Payment not found');
    return found;
  },

  create: async (paymentData: CreatePaymentData): Promise<Payment> => {
    const payload = {
      student_id: paymentData.student_id,
      group_id: paymentData.group_id,
      amount: paymentData.amount,
      payment_month: String(paymentData.date).slice(0, 7) || '1970-01',
      type: 'cash',
    };
    const { data } = await api.post<BackendPayment>('/payments', payload);
    return mapBackendPaymentToPayment(data);
  },

  update: async (_id: string, _paymentData: Partial<CreatePaymentData>): Promise<Payment> => {
    // Backend doesn't provide update endpoint; keep signature for UI compatibility.
    throw new Error('Updating payments is not supported by the backend');
  },

  delete: async (_id: string): Promise<void> => {
    // Backend doesn't provide delete endpoint; keep signature for UI compatibility.
    throw new Error('Deleting payments is not supported by the backend');
  },
};

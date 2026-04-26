// Database Schema Types
export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';
export type UserStatus = 'active' | 'inactive';
export type GroupStatus = 'active' | 'completed' | 'upcoming';
export type AttendanceStatus = 'present' | 'late' | 'absent';

export interface CourseCenter {
  id: string;
  name: string;
  address?: string;
  phone_number?: string;
  status: boolean;
  created_at: string;
  updated_at: string;
  admin?: {
    full_name: string;
    email: string;
    phone_number: string;
    password: string;
  };
}

export interface User {
  id: string;
  full_name: string;
  email?: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  course_center_id?: string;
  parents_name?: string;
  parents_phone?: string;
  parents_telegram_chat_id?: string | null;
  created_at: string;
  password?: string;
}

export interface Subject {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  subject_id: string | null;
  teacher_id: string | null;
  price: number;
  schedule: string;
  start_date: string;
  status: GroupStatus;
  created_at: string;
  // Relations
  subject?: Subject;
  teacher?: User;
  students?: User[];
  student_count?: number;
}

export interface Lesson {
  id: string;
  group_id: string;
  date: string;
  topic: string;
  created_at: string;
  // Relations
  group?: Group;
  attendance?: Attendance[];
}

export interface Attendance {
  id: string;
  lesson_id: string;
  student_id: string;
  status: AttendanceStatus;
  comment?: string;
  grade?: number | null;
  created_at: string;
  // Relations
  lesson?: Lesson;
  student?: User;
}

export interface Payment {
  id: string;
  student_id: string;
  group_id: string | null;
  amount: number;
  date: string;
  created_at: string;
  // Relations
  student?: User;
  group?: Group;
}

export interface GroupStudent {
  group_id: string;
  student_id: string;
  joined_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

// API Response Types
export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterStudentData {
  full_name: string;
  email: string;
  password: string;
  parents_name: string;
  parents_phone: string;
}

export interface RegisterTeacherData {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
}

// Dashboard Stats
export interface SuperAdminStats {
  total_centers: number;
  total_students: number;
  total_revenue: number;
  centers_performance: { name: string; students: number; revenue: number }[];
}

export interface AdminStats {
  total_students: number;
  total_teachers: number;
  active_groups: number;
  monthly_revenue: number;
  revenue_chart: { month: string; revenue: number }[];
  attendance_rate: number;
}

export interface TeacherStats {
  my_groups: Group[];
  today_lessons: Lesson[];
  upcoming_lessons: Lesson[];
  monthly_income: number;
  student_count: number;
}

export interface StudentStats {
  my_groups: Group[];
  next_lesson?: Lesson;
  attendance_rate: number;
  total_debt: number;
  payments: Payment[];
}

// Form Data Types
export interface CreateGroupData {
  name: string;
  subject_id: string;
  teacher_id: string;
  price: number;
  schedule: string;
  start_date: string;
  status: GroupStatus;
}

export interface CreateLessonData {
  group_id: string;
  date: string;
  topic: string;
}

export interface MarkAttendanceData {
  lesson_id: string;
  student_id: string;
  status: AttendanceStatus;
  comment?: string;
  grade?: number | null;
}

export interface CreatePaymentData {
  student_id: string;
  group_id: string | null;
  amount: number;
  date: string;
}

import { createBrowserRouter, Navigate } from 'react-router';
import { RootLayout } from './layouts/RootLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

// Auth pages
import { LoginPage } from './pages/auth/LoginPage';

// Dashboard pages
import { AdminDashboard } from './pages/dashboard/AdminDashboard';
import { TeacherDashboard } from './pages/dashboard/TeacherDashboard';
import { StudentDashboard } from './pages/dashboard/StudentDashboard';

// Users
import { UsersPage } from './pages/users/UsersPage';

// Subjects
import { SubjectsPage } from './pages/subjects/SubjectsPage';

// Groups
import { GroupsPage } from './pages/groups/GroupsPage';
import { GroupDetailPage } from './pages/groups/GroupDetailPage';

// Lessons
import { LessonsPage } from './pages/lessons/LessonsPage';

// Attendance
import { AttendancePage } from './pages/attendance/AttendancePage';

// Payments
import { PaymentsPage } from './pages/payments/PaymentsPage';

// Notifications
import { NotificationsPage } from './pages/notifications/NotificationsPage';

// Profile
import { ProfilePage } from './pages/profile/ProfilePage';

// Course Centers
import { CourseCentersPage } from './pages/course-centers/CourseCentersPage';

// 404
import { NotFound } from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [
      // Auth routes
      {
        Component: AuthLayout,
        children: [
          { path: 'login', Component: LoginPage },
        ],
      },
      // Protected routes
      {
        Component: DashboardLayout,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', Component: AdminDashboard },
          { path: 'dashboard/teacher', Component: TeacherDashboard },
          { path: 'dashboard/student', Component: StudentDashboard },
          { path: 'course-centers', Component: CourseCentersPage },
          { path: 'users', Component: UsersPage },
          { path: 'subjects', Component: SubjectsPage },
          { path: 'groups', Component: GroupsPage },
          { path: 'groups/:id', Component: GroupDetailPage },
          { path: 'lessons', Component: LessonsPage },
          { path: 'attendance', Component: AttendancePage },
          { path: 'payments', Component: PaymentsPage },
          { path: 'notifications', Component: NotificationsPage },
          { path: 'profile', Component: ProfilePage },
        ],
      },
    ],
  },
]);

import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from 'next-themes';
import {
  Bell,
  BookOpen,
  Calendar,
  ChevronLeft,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  Users,
  Languages,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { getInitials } from '../../lib/utils';
import type { UserRole } from '../../types';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
}

const navByRole: Record<UserRole, NavItem[]> = {
  super_admin: [
    { name: 'nav.course_centers', path: '/course-centers', icon: BookOpen },
    { name: 'nav.users', path: '/users', icon: Users },
  ],
  admin: [
    { name: 'nav.dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'nav.users', path: '/users', icon: Users },
    { name: 'nav.subjects', path: '/subjects', icon: BookOpen },
    { name: 'nav.groups', path: '/groups', icon: GraduationCap },
    { name: 'nav.lessons', path: '/lessons', icon: Calendar },
    { name: 'nav.attendance', path: '/attendance', icon: ClipboardCheck },
    { name: 'nav.payments', path: '/payments', icon: CreditCard },
    { name: 'nav.notifications', path: '/notifications', icon: Bell },
  ],
  teacher: [
    { name: 'nav.dashboard', path: '/dashboard/teacher', icon: LayoutDashboard },
    { name: 'nav.groups', path: '/groups', icon: GraduationCap },
    { name: 'nav.notifications', path: '/notifications', icon: Bell },
  ],
  student: [
    { name: 'nav.dashboard', path: '/dashboard/student', icon: LayoutDashboard },
    { name: 'nav.payments', path: '/payments', icon: CreditCard },
    { name: 'nav.notifications', path: '/notifications', icon: Bell },
  ],
};

function getRoleHome(role?: UserRole) {
  if (role === 'super_admin') return '/course-centers';
  if (role === 'teacher') return '/dashboard/teacher';
  if (role === 'student') return '/dashboard/student';
  return '/dashboard';
}

function isAllowedPath(role: UserRole, pathname: string) {
  if (role === 'super_admin' || role === 'admin') return true;

  if (role === 'teacher') {
    return (
      pathname === '/dashboard' ||
      pathname.startsWith('/dashboard/teacher') ||
      pathname.startsWith('/groups') ||
      pathname.startsWith('/notifications') ||
      pathname.startsWith('/profile')
    );
  }

  return (
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/student') ||
    pathname.startsWith('/payments') ||
    pathname.startsWith('/notifications') ||
    pathname.startsWith('/profile')
  );
}

function getPageTitle(pathname: string, role: UserRole, t: any) {
  if (pathname.startsWith('/dashboard')) {
    return role === 'admin'
      ? t('dashboard.admin.title')
      : role === 'teacher'
        ? t('dashboard.teacher.title')
        : t('dashboard.student.title');
  }
  if (pathname.startsWith('/users')) return t('nav.users');
  if (pathname.startsWith('/subjects')) return t('nav.subjects');
  if (pathname.startsWith('/groups')) return t('nav.groups');
  if (pathname.startsWith('/lessons')) return t('nav.lessons');
  if (pathname.startsWith('/attendance')) return t('nav.attendance');
  if (pathname.startsWith('/payments')) return t('nav.payments');
  if (pathname.startsWith('/notifications')) return t('nav.notifications');
  if (pathname.startsWith('/profile')) return t('nav.profile');
  return t('common.title', 'Course Center');
}

function getPageDescription(pathname: string, role: UserRole, t: any) {
  if (pathname.startsWith('/groups') && role === 'teacher') {
    return t('description.groups.teacher');
  }
  if (pathname.startsWith('/attendance') && role === 'admin') {
    return t('description.attendance.admin');
  }
  if (pathname.startsWith('/dashboard') && role === 'teacher') {
    return t('description.dashboard.teacher');
  }
  if (pathname.startsWith('/dashboard') && role === 'admin') {
    return t('description.dashboard.admin');
  }
  return t('description.default');
}

export function DashboardLayout() {
  const { isAuthenticated, user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!user) return;

    if (location.pathname === '/dashboard') {
      navigate(getRoleHome(user.role), { replace: true });
      return;
    }

    if (!isAllowedPath(user.role, location.pathname)) {
      navigate(getRoleHome(user.role), { replace: true });
    }
  }, [location.pathname, navigate, user]);

  if (!user) return null;

  const navItems = navByRole[user.role];
  const pageTitle = getPageTitle(location.pathname, user.role, t);
  const pageDescription = getPageDescription(location.pathname, user.role, t);

  const handleLogout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen bg-background font-sans text-foreground selection:bg-primary/20 selection:text-primary">
      {/* Dynamic Background Elements */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] h-[40%] w-[40%] rounded-full bg-primary/5 blur-[120px] dark:bg-primary/10" />
        <div className="absolute top-[20%] -right-[5%] h-[35%] w-[35%] rounded-full bg-success/5 blur-[100px] dark:bg-success/5" />
        <div className="absolute -bottom-[10%] left-[20%] h-[30%] w-[30%] rounded-full bg-primary/5 blur-[80px]" />
      </div>

      <div className="relative flex h-screen overflow-hidden">
        {/* Sidebar */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="glass-sidebar relative z-30 hidden shrink-0 xl:block"
            >
              <div className="flex h-full w-[280px] flex-col">
                {/* Logo Section */}
                <div className="flex h-[90px] items-center gap-3 px-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-success text-primary-foreground shadow-lg shadow-primary/20">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold tracking-tight text-gradient">Course Center</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">{user.role}</p>
                  </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      location.pathname === item.path ||
                      (item.path !== '/dashboard' && location.pathname.startsWith(`${item.path}/`));

                    return (
                      <Link key={item.path} to={item.path}>
                        <motion.div
                          whileHover={{ x: 4 }}
                          whileTap={{ scale: 0.98 }}
                          className={`group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-soft ${
                            isActive
                              ? 'active-nav-glow bg-primary/10 font-semibold text-primary'
                              : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                          }`}
                        >
                          <div className={`flex h-8 w-8 items-center justify-center rounded-xl transition-soft ${
                            isActive ? 'bg-primary/20 text-primary' : 'bg-transparent text-muted-foreground group-hover:text-primary'
                          }`}>
                            <Icon className="h-4.5 w-4.5" />
                          </div>
                          <span>{t(item.name)}</span>
                          {isActive && (
                            <motion.div
                              layoutId="active-pill"
                              className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
                            />
                          )}
                        </motion.div>
                      </Link>
                    );
                  })}
                </nav>

                {/* User Profile Card */}
                <div className="p-4">
                  <div className="rounded-2xl border border-border/40 bg-accent/30 p-2 transition-soft hover:bg-accent/50">
                    <Link
                      to="/profile"
                      className="flex items-center gap-3 p-2"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                        {getInitials(user.full_name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{user.full_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="relative flex flex-1 flex-col overflow-y-auto">
          {/* Topbar */}
          <header className="sticky top-0 z-20 h-[90px] w-full shrink-0 border-b border-border/40 bg-background/60 backdrop-blur-2xl">
            <div className="flex h-full items-center justify-between gap-4 px-6 lg:px-8">
              {/* Topbar Left */}
              <div className="flex items-center gap-6">
                <button
                  onClick={() => setSidebarOpen((open) => !open)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-border/60 bg-background/50 text-foreground transition-soft hover:bg-accent hover:shadow-md"
                >
                  {sidebarOpen ? <ChevronLeft className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>

                <div className="hidden md:block">
                  <h1 className="text-lg font-bold tracking-tight text-gradient">{pageTitle}</h1>
                  <p className="text-xs font-medium text-muted-foreground">{pageDescription}</p>
                </div>
              </div>

              {/* Topbar Middle: Mock Search */}
              <div className="hidden max-w-md flex-1 xl:block">
                <div className="relative group">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-soft group-focus-within:text-primary" />
                  <input
                    type="text"
                    placeholder={t('common.quick_search', 'Quick search modules...')}
                    className="h-10 w-full rounded-2xl border border-border/60 bg-accent/30 pl-10 pr-4 text-sm outline-none transition-soft focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/5"
                  />
                </div>
              </div>

              {/* Topbar Right */}
              <div className="flex items-center gap-3">
                <div className="mr-2 hidden flex-col items-end lg:flex">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60">
                    {new Date().toLocaleDateString(i18n.language === 'uz' ? 'uz-UZ' : i18n.language === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'long' })}
                  </p>
                  <p className="text-sm font-bold">
                    {new Date().toLocaleDateString(i18n.language === 'uz' ? 'uz-UZ' : i18n.language === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short' })}
                  </p>
                </div>

                <div className="flex h-11 items-center gap-1 rounded-2xl border border-border/40 bg-accent/30 p-1">
                  <LanguageSwitcher />


                  <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-soft hover:bg-background hover:text-foreground hover:shadow-sm"
                  >
                    {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
                  </button>
                  {user.role !== 'super_admin' && (
                    <Link
                      to="/notifications"
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-soft hover:bg-background hover:text-foreground hover:shadow-sm"
                    >
                      <Bell className="h-4.5 w-4.5" />
                    </Link>
                  )}
                </div>

                <div className="h-8 w-px bg-border/40" />

                <button
                  onClick={handleLogout}
                  className="flex h-10 items-center justify-center rounded-2xl bg-danger/10 px-4 text-sm font-bold text-danger transition-soft hover:bg-danger hover:text-white"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">{t('nav.logout')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Page Rendering Area */}
          <main className="flex-1 px-6 py-8 lg:px-10">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 20, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
            >
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  );
}

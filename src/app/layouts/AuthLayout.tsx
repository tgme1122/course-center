import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { GraduationCap, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuthStore } from '../../stores/authStore';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';

export function AuthLayout() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuthStore();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        navigate('/dashboard', { replace: true });
      } else if (user.role === 'teacher') {
        navigate('/dashboard/teacher', { replace: true });
      } else {
        navigate('/dashboard/student', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background px-4 py-10 text-foreground">
      {/* Olive gradient background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(107,142,35,0.08),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(163,199,109,0.06),transparent_40%)]" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">Course Center</p>
            <p className="text-xs text-muted-foreground">{t('auth.login_desc')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-all duration-200 hover:bg-accent"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <div className="relative z-10 flex min-h-[calc(100vh-7rem)] items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{t('auth.welcome')}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t('auth.login_desc')}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-8 shadow-lg dark:bg-card/80 dark:backdrop-blur-xl dark:border-white/[0.08]">
            <Outlet />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

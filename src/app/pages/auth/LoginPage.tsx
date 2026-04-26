import { Link, useNavigate } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { authService } from '../../../lib/services/auth.service';
import { useAuthStore } from '../../../stores/authStore';
import { LoginCredentials } from '../../../types';
import { LogIn, Loader2 } from 'lucide-react';
import { getApiErrorMessage } from '../../../lib/api';
import { isFirebaseConfigured, signInWithGoogleIdToken } from '../../../lib/firebase';
import { useTranslation } from 'react-i18next';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginCredentials>();

  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      toast.success(t('common.success'));

      // Navigate based on role
      if (data.user.role === 'admin') {
        navigate('/dashboard');
      } else if (data.user.role === 'teacher') {
        navigate('/dashboard/teacher');
      } else {
        navigate('/dashboard/student');
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const googleMutation = useMutation({
    mutationFn: async () => {
      const idToken = await signInWithGoogleIdToken();
      return authService.googleLogin(idToken);
    },
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      toast.success(t('common.success'));
      if (data.user.role === 'admin') {
        navigate('/dashboard');
      } else if (data.user.role === 'teacher') {
        navigate('/dashboard/teacher');
      } else {
        navigate('/dashboard/student');
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const onSubmit = (data: LoginCredentials) => {
    loginMutation.mutate(data);
  };

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-xl font-semibold tracking-tight">{t('auth.login_title')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('auth.login_desc')}</p>
      </div>

      <div className="space-y-4">
        <Button
          type="button"
          className="w-full"
          variant="outline"
          disabled={googleMutation.isPending || loginMutation.isPending || !isFirebaseConfigured()}
          onClick={() => {
            if (!isFirebaseConfigured()) {
              toast.error('Google sign-in is not configured. Set VITE_FIREBASE_* environment variables.');
              return;
            }
            googleMutation.mutate();
          }}
        >
          {googleMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in with Google...
            </>
          ) : (
            <>Continue with Google</>
          )}
        </Button>

        <div className="space-y-2">
          <div className="relative h-px bg-border" />
          <p className="text-center text-xs text-muted-foreground">{t('auth.login_title')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@gmail.com"
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Invalid email',
              },
            })}
          />
          {errors.email && (
            <p className="text-sm text-danger">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">{t('auth.password')}</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register('password', {
              required: 'Password is required',
              minLength: {
                value: 8,
                message: 'Password must be at least 8 characters',
              },
            })}
          />
          {errors.password && (
            <p className="text-sm text-danger">{errors.password.message}</p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={loginMutation.isPending || googleMutation.isPending}
        >
          {loginMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('auth.logging_in')}
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              {t('auth.login_button')}
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Welcome to the course center portal. Please login to continue.
        </p>
      </div>
    </div>
  );
}

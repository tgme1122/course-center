import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { authService } from '../../../lib/services/auth.service';
import { useAuthStore } from '../../../stores/authStore';
import { RegisterStudentData, RegisterTeacherData } from '../../../types';
import { UserPlus, Loader2, GraduationCap, Users } from 'lucide-react';
import { getApiErrorMessage } from '../../../lib/api';
import { isFirebaseConfigured, signInWithGoogleIdToken } from '../../../lib/firebase';

type Role = 'student' | 'teacher';

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [selectedRole, setSelectedRole] = useState<Role>('student');

  const {
    register: registerStudent,
    handleSubmit: handleStudentSubmit,
    formState: { errors: studentErrors },
  } = useForm<RegisterStudentData>();

  const {
    register: registerTeacher,
    handleSubmit: handleTeacherSubmit,
    formState: { errors: teacherErrors },
  } = useForm<RegisterTeacherData>();

  const studentMutation = useMutation({
    mutationFn: authService.registerStudent,
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      toast.success('Registration successful!');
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

  const teacherMutation = useMutation({
    mutationFn: authService.registerTeacher,
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      toast.success('Registration successful!');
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
      toast.success('Signed in with Google');
      if (data.user.role === 'admin') {
        navigate('/dashboard');
      } else  if (data.user.role === 'teacher') {
        navigate('/dashboard/teacher');
      } else {
        navigate('/dashboard/student');
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const onStudentSubmit = (data: RegisterStudentData) => {
    studentMutation.mutate(data);
  };

  const onTeacherSubmit = (data: RegisterTeacherData) => {
    teacherMutation.mutate(data);
  };

  return (
    <div>
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold mb-2">Create an account</h2>
        <p className="text-white/60 text-sm">Choose your role to get started</p>
      </div>

      <div className="space-y-4 mb-6">
        <Button
          type="button"
          className="w-full"
          variant="outline"
          disabled={
            googleMutation.isPending ||
            studentMutation.isPending ||
            teacherMutation.isPending ||
            !isFirebaseConfigured()
          }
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
              <Loader2 className="w-4 h-4 animate-spin" />
              Continuing with Google...
            </>
          ) : (
            <>Continue with Google</>
          )}
        </Button>
        <div className="space-y-2">
          <div className="relative h-px bg-white/10" />
          <p className="text-center text-xs text-white/40">or register with email</p>
        </div>
      </div>

      {/* Role selection */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={() => setSelectedRole('student')}
          className={`p-4 rounded-xl border-2 transition-all ${
            selectedRole === 'student'
              ? 'border-blue-500 bg-blue-500/20'
              : 'border-white/10 bg-white/5 hover:bg-white/10'
          }`}
        >
          <GraduationCap className="w-8 h-8 mx-auto mb-2" />
          <div className="font-medium">Student</div>
        </button>
        <button
          onClick={() => setSelectedRole('teacher')}
          className={`p-4 rounded-xl border-2 transition-all ${
            selectedRole === 'teacher'
              ? 'border-blue-500 bg-blue-500/20'
              : 'border-white/10 bg-white/5 hover:bg-white/10'
          }`}
        >
          <Users className="w-8 h-8 mx-auto mb-2" />
          <div className="font-medium">Teacher</div>
        </button>
      </div>

      <AnimatePresence mode="wait">
        {selectedRole === 'student' ? (
          <motion.form
            key="student"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            onSubmit={handleStudentSubmit(onStudentSubmit)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="student-name">Full Name</Label>
              <Input
                id="student-name"
                placeholder="John Doe"
                {...registerStudent('full_name', { required: 'Name is required' })}
              />
              {studentErrors.full_name && (
                <p className="text-sm text-red-400">{studentErrors.full_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-email">Email</Label>
              <Input
                id="student-email"
                type="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                {...registerStudent('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Invalid email',
                  },
                })}
              />
              {studentErrors.email && (
                <p className="text-sm text-red-400">{studentErrors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-password">Password</Label>
              <Input
                id="student-password"
                type="password"
                placeholder="••••••••"
                {...registerStudent('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Min 8 characters' },
                })}
              />
              {studentErrors.password && (
                <p className="text-sm text-red-400">{studentErrors.password.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="parent-name">Parent's Name</Label>
              <Input
                id="parent-name"
                placeholder="Jane Doe"
                {...registerStudent('parents_name', { required: 'Parent name is required' })}
              />
              {studentErrors.parents_name && (
                <p className="text-sm text-red-400">{studentErrors.parents_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="parent-phone">Parent's Phone</Label>
              <Input
                id="parent-phone"
                type="tel"
                placeholder="+998901234567"
                {...registerStudent('parents_phone', {
                  required: 'Parent phone is required',
                  pattern: { value: /^\+?[0-9]{10,15}$/, message: 'Invalid phone' },
                })}
              />
              {studentErrors.parents_phone && (
                <p className="text-sm text-red-400">{studentErrors.parents_phone.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={studentMutation.isPending || googleMutation.isPending}
            >
              {studentMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Register as Student
                </>
              )}
            </Button>
          </motion.form>
        ) : (
          <motion.form
            key="teacher"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            onSubmit={handleTeacherSubmit(onTeacherSubmit)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="teacher-name">Full Name</Label>
              <Input
                id="teacher-name"
                placeholder="John Smith"
                {...registerTeacher('full_name', { required: 'Name is required' })}
              />
              {teacherErrors.full_name && (
                <p className="text-sm text-red-400">{teacherErrors.full_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="teacher-email">Email</Label>
              <Input
                id="teacher-email"
                type="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                {...registerTeacher('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Invalid email',
                  },
                })}
              />
              {teacherErrors.email && (
                <p className="text-sm text-red-400">{teacherErrors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="teacher-password">Password</Label>
              <Input
                id="teacher-password"
                type="password"
                placeholder="••••••••"
                {...registerTeacher('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Min 8 characters' },
                })}
              />
              {teacherErrors.password && (
                <p className="text-sm text-red-400">{teacherErrors.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="teacher-phone">Telefon raqami</Label>
              <Input
                id="teacher-phone"
                type="tel"
                placeholder="+998901234567"
                {...registerTeacher('phone_number', {
                  required: 'Telefon raqami talab qilinadi',
                  pattern: {
                    value: /^\+?[0-9]{10,15}$/,
                    message: 'Noto‘g‘ri telefon raqami (masalan: +998901234567)',
                  },
                })}
              />
              {teacherErrors.phone_number && (
                <p className="text-sm text-red-400">
                  {teacherErrors.phone_number.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={teacherMutation.isPending || googleMutation.isPending}
            >
              {teacherMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Register as Teacher
                </>
              )}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="mt-6 text-center">
        <p className="text-sm text-white/60">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-500 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

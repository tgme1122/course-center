import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { useAuthStore } from '../../../stores/authStore';
import { usersService } from '../../../lib/services/users.service';
import { authService } from '../../../lib/services/auth.service';
import { getInitials, formatPhoneNumber } from '../../../lib/utils';
import { User, Lock, Save, Loader2, Send, MessageCircle, ExternalLink, RefreshCw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../../../lib/api';
import { telegramService } from '../../../lib/services/telegram.service';
import { useTranslation } from 'react-i18next';

export function ProfilePage() {
  const { t } = useTranslation();
  const { user, token, setAuth } = useAuthStore();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    defaultValues: {
      full_name: user?.full_name || '',
      phone: user?.phone || '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<{ current_password: string; new_password: string; confirm_password: string }>();

  const updateProfileMutation = useMutation({
    mutationFn: (data: { full_name: string; phone: string }) =>
      usersService.updateProfile(data),
    onSuccess: (updatedUser) => {
      const nextToken = token ?? localStorage.getItem('authToken') ?? localStorage.getItem('auth_token');
      if (nextToken) {
        setAuth(updatedUser, nextToken);
      }
      toast.success(t('common.success'));
      setIsEditingProfile(false);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: ({ current_password, new_password }: { current_password: string; new_password: string }) =>
      authService.changePassword(current_password, new_password),
    onSuccess: async () => {
      const nextToken = token ?? localStorage.getItem('authToken') ?? localStorage.getItem('auth_token');
      if (nextToken) {
        const refreshed = await usersService.getMe(nextToken);
        setAuth(refreshed, nextToken);
      }
      toast.success(t('common.success'));
      setIsChangingPassword(false);
      resetPassword();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const onProfileSubmit = (data: { full_name: string; phone: string }) => {
    updateProfileMutation.mutate(data);
  };

  const onPasswordSubmit = (data: { current_password: string; new_password: string; confirm_password: string }) => {
    if (data.new_password !== data.confirm_password) {
      toast.error(t('profile.passwords_mismatch'));
      return;
    }
    changePasswordMutation.mutate({
      current_password: data.current_password,
      new_password: data.new_password,
    });
  };

  const { data: telegramStatus, refetch: refetchStatus } = useQuery({
    queryKey: ['telegram-status'],
    queryFn: telegramService.getStatus,
  });

  const generateLinkMutation = useMutation({
    mutationFn: telegramService.generateLink,
    onSuccess: (data) => {
      window.open(data.telegram_link, '_blank');
      toast.info(t('profile.telegram_opened'));
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  const disconnectMutation = useMutation({
    mutationFn: telegramService.disconnect,
    onSuccess: () => {
      refetchStatus();
      toast.success(t('common.success'));
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  const toggleNotificationsMutation = useMutation({
    mutationFn: telegramService.toggleNotifications,
    onSuccess: () => {
      refetchStatus();
      toast.success(t('profile.notifications_updated'));
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-4xl pb-10">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-semibold tracking-tight text-gradient">{t('profile.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('profile.subtitle')}</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <User className="h-4.5 w-4.5" />
                {t('profile.info')}
              </CardTitle>
              {!isEditingProfile && (
                <Button onClick={() => setIsEditingProfile(true)} variant="outline" size="sm">
                  {t('common.edit')}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!isEditingProfile ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-xl font-semibold text-primary">
                    {getInitials(user.full_name)}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{user.full_name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{user.role}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-6 pt-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{t('profile.email')}</p>
                    <p className="text-sm font-medium break-all">{user.email || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{t('profile.phone')}</p>
                    <p className="text-sm font-medium">{formatPhoneNumber(user.phone)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{t('profile.status')}</p>
                    <p className="text-sm font-medium capitalize">{user.status}</p>
                  </div>
                  {user.role === 'student' && (
                    <>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">{t('profile.parents_name')}</p>
                        <p className="text-sm font-medium">{user.parents_name || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">{t('profile.parents_phone')}</p>
                        <p className="text-sm font-medium">{user.parents_phone ? formatPhoneNumber(user.parents_phone) : '—'}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">{t('profile.full_name')}</Label>
                  <Input
                    id="full_name"
                    {...registerProfile('full_name', { required: true })}
                  />
                  {profileErrors.full_name && (
                    <p className="text-sm text-danger">{profileErrors.full_name.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t('profile.phone')}</Label>
                  <Input
                    id="phone"
                    type="tel"
                    {...registerProfile('phone', {
                      required: t('profile.phone_required') || 'Phone is required',
                      pattern: { value: /^\+?[0-9]{10,15}$/, message: t('profile.invalid_phone') || 'Invalid phone' },
                    })}
                  />
                  {profileErrors.phone && (
                    <p className="text-sm text-danger">{profileErrors.phone.message}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={updateProfileMutation.isPending}>
                    {updateProfileMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t('common.saving')}
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        {t('common.save')}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditingProfile(false)}
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4.5 w-4.5" />
                {t('profile.change_password')}
              </CardTitle>
              {!isChangingPassword && (
                <Button onClick={() => setIsChangingPassword(true)} variant="outline" size="sm">
                  {t('profile.change_password')}
                </Button>
              )}
            </div>
          </CardHeader>
          {isChangingPassword && (
            <CardContent>
              <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current_password">{t('profile.current_password')}</Label>
                  <Input
                    id="current_password"
                    type="password"
                    {...registerPassword('current_password', { required: true })}
                  />
                  {passwordErrors.current_password && (
                    <p className="text-sm text-danger">{passwordErrors.current_password.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new_password">{t('profile.new_password')}</Label>
                  <Input
                    id="new_password"
                    type="password"
                    {...registerPassword('new_password', {
                      required: true,
                      minLength: { value: 8, message: t('profile.password_min_length') || 'Min 8 characters' },
                    })}
                  />
                  {passwordErrors.new_password && (
                    <p className="text-sm text-danger">{passwordErrors.new_password.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm_password">{t('profile.confirm_password')}</Label>
                  <Input
                    id="confirm_password"
                    type="password"
                    {...registerPassword('confirm_password', { required: true })}
                  />
                  {passwordErrors.confirm_password && (
                    <p className="text-sm text-danger">{passwordErrors.confirm_password.message}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={changePasswordMutation.isPending}>
                    {changePasswordMutation.isPending ? t('common.editing') : t('profile.change_password')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsChangingPassword(false);
                      resetPassword();
                    }}
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </CardContent>
          )}
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.24 }}
      >
        <Card className="overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-4.5 w-4.5" />
                {t('profile.telegram_title')}
              </CardTitle>
              {telegramStatus?.connected && (
                <div className="flex items-center gap-2 rounded-full bg-success/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-success border border-success/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                  {t('profile.telegram_connected')}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <p className="text-sm font-medium">{t('profile.telegram_desc')}</p>
                <p className="text-xs text-muted-foreground max-w-md">
                  {t('profile.telegram_desc')}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                {!telegramStatus?.connected ? (
                  <Button 
                    onClick={() => generateLinkMutation.mutate()}
                    disabled={generateLinkMutation.isPending}
                    className="bg-[#0088cc] hover:bg-[#007bb5] text-white border-none shadow-lg shadow-blue-500/20"
                  >
                    {generateLinkMutation.isPending ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="mr-2 h-4 w-4" />
                    )}
                    {t('profile.connect_telegram')}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleNotificationsMutation.mutate(!telegramStatus.notifications_enabled)}
                      disabled={toggleNotificationsMutation.isPending}
                    >
                      {telegramStatus.notifications_enabled ? t('profile.disable_alerts') : t('profile.enable_alerts')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger/10 hover:text-danger"
                      onClick={() => {
                        if (confirm(t('profile.disconnect_confirm'))) {
                          disconnectMutation.mutate();
                        }
                      }}
                      disabled={disconnectMutation.isPending}
                    >
                      <XCircle className="mr-2 h-4 w-4" />
                      {t('profile.disconnect_telegram')}
                    </Button>
                  </>
                )}
              </div>
            </div>

            {telegramStatus?.connected && (
              <div className="mt-6 rounded-2xl bg-accent/30 p-4 border border-border/40">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ExternalLink className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Bot: @{telegramStatus.bot_username}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t('profile.telegram_bot_info')}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}


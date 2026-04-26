import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Pagination } from '../../components/ui/pagination';
import {
  useUsersList,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from '../../../hooks/useUsers';
import { formatDate, formatPhoneNumber } from '../../../lib/utils';
import { Users, Search, Plus, Edit2, Trash2, Loader2, Filter, Copy, Check, MessageSquare } from 'lucide-react';
import { telegramService } from '../../../lib/services/telegram.service';
import { toast } from 'sonner';
import { Label } from '../../components/ui/label';
import { getApiErrorMessage } from '../../../lib/api';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../../stores/authStore';
import { courseCentersService } from '../../../lib/services/courseCenters.service';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';
import { CourseCenter, User, UserRole } from '../../../types';

export function UsersPage() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isSuccessDialogOpen, setIsSuccessDialogOpen] = useState(false);
  const [newlyCreatedUserLink, setNewlyCreatedUserLink] = useState<{ name: string; link: string } | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  
  const { user: currentUser } = useAuthStore();
  const [centers, setCenters] = useState<CourseCenter[]>([]);

  const [createForm, setCreateForm] = useState<{
    full_name: string;
    email: string;
    phone: string;
    password: string;
    role: UserRole;
    course_center_id: string;
  }>({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'student',
    course_center_id: '',
  });

  const [editForm, setEditForm] = useState<{
    full_name: string;
    phone: string;
    role: UserRole;
    status: 'active' | 'inactive';
    parents_phone: string;
    course_center_id: string;
  }>({
    full_name: '',
    phone: '',
    role: 'student',
    status: 'active',
    parents_phone: '',
    course_center_id: '',
  });

  useEffect(() => {
    if (currentUser?.role === 'super_admin') {
      courseCentersService.getAll().then(setCenters);
    }
  }, [currentUser]);

  const { data, isLoading, isError, error } = useUsersList({ 
      role: roleFilter === 'all' ? undefined : roleFilter,
      page: currentPage,
      limit: itemsPerPage
  });

  const usersResponse = data || { total: 0, items: [] };
  const users = usersResponse.items;
  const totalCount = usersResponse.total;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();


  useEffect(() => {
    if (!isError) return;
    toast.error(getApiErrorMessage(error));
  }, [isError, error]);

  const filteredUsers = users.filter((user) =>
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.phone.includes(searchTerm)
  );

  const openEdit = (user: User) => {
    // FIXED: Edit action opens modal instead of doing nothing.
    setEditingUser(user);
    setEditForm({
      full_name: user.full_name ?? '',
      phone: user.phone ?? '',
      role: user.role,
      status: user.status,
      parents_phone: user.parents_phone ?? '',
      course_center_id: user.course_center_id ?? '',
    });
    setIsEditDialogOpen(true);
  };

  const openDelete = (user: User) => {
    // FIXED: Delete action opens confirmation modal (Uzbek text).
    setDeletingUser(user);
    setIsDeleteDialogOpen(true);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-danger/10 text-danger border-danger/20';
      case 'teacher':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'student':
        return 'bg-success/10 text-success border-success/20';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('users.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('users.desc')}</p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          {t('users.add')}
        </Button>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4 flex-wrap">
              <div className="flex-1 min-w-[280px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t('users.search_placeholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-1.5">
                {currentUser?.role !== 'super_admin' && ['all', 'admin', 'teacher', 'student'].map((role) => (
                  <Button
                    key={role}
                    variant={roleFilter === role ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setRoleFilter(role);
                      setCurrentPage(1);
                    }}
                  >
                    {t(`users.roles.${role}`)}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4.5 w-4.5" />
              {t('users.title')} ({filteredUsers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('common.not_found')}</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('users.table.fullname')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('users.table.phone')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('users.table.role')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('users.table.status')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('users.table.joined')}</th>
                        <th className="text-right py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('users.table.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user, i) => (
                        <motion.tr
                          key={user.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 + i * 0.03 }}
                          className="border-b border-border/50 transition-colors duration-150 hover:bg-accent/50"
                        >
                          <td className="py-3 px-4">
                            <div className="text-sm font-medium">{user.full_name}</div>
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {formatPhoneNumber(user.phone)}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border capitalize ${getRoleBadgeColor(user.role)}`}
                            >
                              {t(`users.roles.${user.role}`)}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border capitalize ${
                                user.status === 'active'
                                  ? 'bg-success/10 text-success border-success/20'
                                  : 'bg-danger/10 text-danger border-danger/20'
                              }`}
                            >
                              {t(`users.dialog.status_${user.status}`)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {formatDate(user.created_at)}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              {(user.role !== 'admin' || currentUser?.role === 'super_admin') && (
                                <>
                                  <Button variant="ghost" size="icon" onClick={() => openEdit(user)}>
                                    <Edit2 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openDelete(user)}
                                  >
                                    <Trash2 className="h-4 w-4 text-danger" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {t('users.table.showing', { count: users.length, total: totalCount })}
                  </p>
                  <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Create User Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.dialog.add_title')}</DialogTitle>
            <DialogDescription>{t('users.dialog.add_desc')}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="create_full_name">{t('users.dialog.full_name')}</Label>
              <Input
                id="create_full_name"
                value={createForm.full_name}
                onChange={(e) => setCreateForm((p) => ({ ...p, full_name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create_email">{t('users.dialog.email')}</Label>
              <Input
                id="create_email"
                value={createForm.email}
                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create_phone">{t('users.dialog.phone')}</Label>
              <Input
                id="create_phone"
                value={createForm.phone}
                onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create_password">{t('users.dialog.password')}</Label>
              <Input
                id="create_password"
                type="password"
                value={createForm.password}
                onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t('users.table.role')}</Label>
              <div className="flex flex-wrap gap-1.5">
                {(['student', 'teacher', 'admin'] as UserRole[]).map((r) => (
                  <Button
                    key={r}
                    type="button"
                    size="sm"
                    variant={createForm.role === r ? 'default' : 'outline'}
                    onClick={() => setCreateForm((p) => ({ ...p, role: r }))}
                  >
                    {t(`users.roles.${r}`)}
                  </Button>
                ))}
              </div>
            </div>
            {currentUser?.role === 'super_admin' && (
              <div className="grid gap-2">
                <Label>{t('course_centers.title')}</Label>
                <select
                  className="flex h-11 w-full rounded-2xl border border-border/60 bg-background/50 px-3 py-2 text-sm outline-none transition-soft focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/5"
                  value={createForm.course_center_id}
                  onChange={(e) => setCreateForm(p => ({ ...p, course_center_id: e.target.value }))}
                >
                  <option value="">{t('course_centers.select_placeholder')}</option>
                  {centers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={() => setIsCreateDialogOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={createMutation.isPending}
              onClick={() => {
                createMutation.mutate({
                  full_name: createForm.full_name,
                  email: createForm.email,
                  phone: createForm.phone,
                  password: createForm.password,
                  role: createForm.role,
                  course_center_id: createForm.course_center_id || undefined,
                }, {
                  onSuccess: async (newUser) => {
                    setIsCreateDialogOpen(false);
                    setCreateForm({ full_name: '', email: '', phone: '', password: '', role: 'student', course_center_id: '' });
                    
                    // Fetch Telegram link for the new user automatically
                    try {
                      const linkData = await telegramService.generateLinkForUser(newUser.id);
                      setNewlyCreatedUserLink({ name: linkData.user_name, link: linkData.telegram_link });
                      setIsSuccessDialogOpen(true);
                    } catch (err) {
                      toast.error(t('common.error'));
                    }
                  }
                });
              }}
            >
              {createMutation.isPending ? t('common.saving') : t('common.create')}
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setEditingUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.dialog.edit_title')}</DialogTitle>
            <DialogDescription>{t('users.dialog.edit_desc')}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit_full_name">{t('users.dialog.full_name')}</Label>
              <Input
                id="edit_full_name"
                value={editForm.full_name}
                onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit_phone">{t('users.dialog.phone')}</Label>
              <Input
                id="edit_phone"
                value={editForm.phone}
                onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t('users.table.role')}</Label>
              <div className="flex flex-wrap gap-1.5">
                {(['student', 'teacher', 'admin'] as UserRole[]).map((r) => (
                  <Button
                    key={r}
                    type="button"
                    size="sm"
                    variant={editForm.role === r ? 'default' : 'outline'}
                    onClick={() => setEditForm((p) => ({ ...p, role: r }))}
                  >
                    {t(`users.roles.${r}`)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t('users.table.status')}</Label>
              <div className="flex gap-1.5">
                {(['active', 'inactive'] as const).map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="sm"
                    variant={editForm.status === s ? 'default' : 'outline'}
                    onClick={() => setEditForm((p) => ({ ...p, status: s }))}
                  >
                    {t(`users.dialog.status_${s}`)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit_parents_phone">{t('users.dialog.parents_phone')}</Label>
              <Input
                id="edit_parents_phone"
                value={editForm.parents_phone}
                onChange={(e) => setEditForm((p) => ({ ...p, parents_phone: e.target.value }))}
              />
            </div>
            {currentUser?.role === 'super_admin' && (
              <div className="grid gap-2">
                <Label>{t('course_centers.title')}</Label>
                <select
                  className="flex h-11 w-full rounded-2xl border border-border/60 bg-background/50 px-3 py-2 text-sm outline-none transition-soft focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/5"
                  value={editForm.course_center_id}
                  onChange={(e) => setEditForm(p => ({ ...p, course_center_id: e.target.value }))}
                >
                  <option value="">{t('course_centers.select_placeholder')}</option>
                  {centers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={() => setIsEditDialogOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={!editingUser || updateMutation.isPending}
              onClick={() => {
                if (!editingUser) return;
                updateMutation.mutate({
                  id: editingUser.id,
                  patch: {
                    full_name: editForm.full_name,
                    phone: editForm.phone,
                    role: editForm.role,
                    status: editForm.status,
                    parents_phone: editForm.parents_phone || undefined,
                    course_center_id: editForm.course_center_id || undefined,
                  },
                }, {
                  onSuccess: () => {
                    setIsEditDialogOpen(false);
                    setEditingUser(null);
                  }
                });
              }}
            >
              {updateMutation.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border-border/40 bg-card/95 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('users.dialog.delete_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('users.dialog.delete_desc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (!deletingUser) return;
                deleteMutation.mutate(deletingUser.id, {
                  onSuccess: () => {
                    setIsDeleteDialogOpen(false);
                    setDeletingUser(null);
                  }
                });
              }}
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Success Dialog with Telegram Link */}
      <Dialog open={isSuccessDialogOpen} onOpenChange={setIsSuccessDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border/40 bg-card/95 backdrop-blur-xl">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
              <Check className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-xl">{t('users.dialog.success_title')}</DialogTitle>
            <DialogDescription className="text-center">
              {t('users.dialog.success_desc', { name: newlyCreatedUserLink?.name })}
            </DialogDescription>
          </DialogHeader>

          {newlyCreatedUserLink && (
            <div className="mt-4 space-y-4">
              <div className="relative group">
                <div className="flex items-center gap-2 rounded-xl border border-border/40 bg-accent/30 p-1.5 focus-within:border-primary/50 transition-all">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <input
                    readOnly
                    value={newlyCreatedUserLink.link}
                    className="flex-1 bg-transparent px-1 text-xs font-medium outline-none select-all"
                  />
                  <Button
                    size="sm"
                    className="h-8 rounded-lg px-3 text-[10px] font-bold uppercase tracking-wider"
                    onClick={() => {
                      navigator.clipboard.writeText(newlyCreatedUserLink.link);
                      toast.success(t('users.dialog.copied'));
                    }}
                  >
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    {t('users.dialog.copy')}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl bg-primary/5 p-4 border border-primary/10">
                <p className="text-[10px] uppercase font-bold tracking-widest text-primary/70 mb-1">{t('users.dialog.tip_title')}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t('users.dialog.tip_desc')}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="sm:justify-center">
            <Button className="w-full sm:w-auto" onClick={() => setIsSuccessDialogOpen(false)}>
              {t('users.dialog.ok')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

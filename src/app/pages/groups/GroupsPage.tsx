import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import {
  Calendar,
  GraduationCap,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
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
import { 
  useGroupsList, 
  useCreateGroup,
  useUpdateGroup,
  useDeleteGroup,
} from '../../../hooks/useGroups';
import { useUsersList } from '../../../hooks/useUsers';
import { useQuery } from '@tanstack/react-query';
import { subjectsService } from '../../../lib/services/subjects.service';
import { useAuthStore } from '../../../stores/authStore';
import { useTranslation } from 'react-i18next';
import type { CreateGroupData, Group, GroupStatus, User } from '../../../types';


const initialCreateForm: CreateGroupData = {
  name: '',
  subject_id: '',
  teacher_id: '',
  price: 0,
  schedule: '',
  start_date: '',
  status: 'active',
};

function getStatusBadge(status: GroupStatus) {
  if (status === 'completed') return 'bg-muted text-muted-foreground';
  if (status === 'upcoming') return 'bg-primary/10 text-primary';
  return 'bg-success/10 text-success';
}

export function GroupsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateGroupData>(initialCreateForm);

  // Edit state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [editForm, setEditForm] = useState<CreateGroupData>(initialCreateForm);

  // Delete state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null);

  const { data: allHydratedGroups = [], isLoading } = useGroupsList();

  const groups = useMemo(() => {
    if (user?.role === 'teacher') {
      return allHydratedGroups.filter((g) => g.teacher_id === user.id);
    }
    return allHydratedGroups;
  }, [allHydratedGroups, user]);

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects'],
    enabled: user?.role === 'admin',
    queryFn: subjectsService.getAll,
    staleTime: 1000 * 60 * 30, // Subjects change very rarely
  });

  const { data: teachersResponse } = useUsersList({ 
    role: 'teacher',
    limit: 100 
  });
  const teachers = teachersResponse?.items || [];

  const createMutation = useCreateGroup();
  const updateMutation = useUpdateGroup();
  const deleteMutation = useDeleteGroup();

  const filteredGroups = useMemo(
    () =>
      groups.filter((group) => group.name.toLowerCase().includes(searchTerm.toLowerCase())),
    [groups, searchTerm]
  );

  const openEditModal = (group: Group) => {
    setEditingGroup(group);
    setEditForm({
      name: group.name,
      subject_id: group.subject_id || '',
      teacher_id: group.teacher_id || '',
      price: group.price,
      schedule: group.schedule,
      start_date: group.start_date ? group.start_date.slice(0, 10) : '',
      status: group.status,
    });
    setIsEditOpen(true);
  };

  const openDeleteModal = (group: Group) => {
    setDeletingGroup(group);
    setIsDeleteOpen(true);
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('groups.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user?.role === 'admin'
              ? t('groups.description_admin')
              : t('groups.description_teacher')}
          </p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('groups.create')}
          </Button>
        )}
      </motion.div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t('groups.search_placeholder')}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-4.5 w-4.5" />
            {user?.role === 'teacher' ? t('groups.my_groups') : t('groups.all_groups')} ({filteredGroups.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
              {t('groups.not_found')}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredGroups.map((group, index) => (
                <motion.div
                  key={group.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.04 * index }}
                  className="h-full rounded-xl border border-border bg-background p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-md"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-lg px-2 py-0.5 text-xs font-medium capitalize ${getStatusBadge(group.status)}`}>
                        {t(`groups.dialog.${group.status}`)}
                      </span>
                      {user?.role === 'admin' && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => openEditModal(group)}>
                              <Pencil className="h-4 w-4" />
                              {t('common.edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onClick={() => openDeleteModal(group)}>
                              <Trash2 className="h-4 w-4" />
                              {t('common.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                  <p className="font-semibold">{group.name}</p>
                  <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5" />
                      <span>{t('groups.students_count', { count: group.student_count ?? 0 })}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{group.schedule || t('groups.no_schedule')}</span>
                    </div>
                    <div className="text-xs">
                      {t('groups.teacher')}: {group.teacher?.full_name || t('groups.not_assigned')}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-border/40">
                    <Link to={`/groups/${group.id}`}>
                      <Button variant="outline" size="sm" className="w-full rounded-lg text-xs font-semibold h-8">
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                        {t('groups.open_group')}
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Group Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('groups.dialog.create_title')}</DialogTitle>
            <DialogDescription>
              {t('groups.dialog.create_desc')}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="group_name">{t('groups.dialog.name_label')}</Label>
              <Input
                id="group_name"
                value={createForm.name}
                onChange={(event) =>
                  setCreateForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>

            <div className="grid gap-2">
              <Label>{t('groups.dialog.subject_label')}</Label>
              <Select
                value={createForm.subject_id}
                onValueChange={(value) =>
                  setCreateForm((current) => ({ ...current, subject_id: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('groups.dialog.subject_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>{t('groups.dialog.teacher_label')}</Label>
              <Select
                value={createForm.teacher_id}
                onValueChange={(value) =>
                  setCreateForm((current) => ({ ...current, teacher_id: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('groups.dialog.teacher_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher: User) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="group_price">{t('groups.dialog.price_label')}</Label>
                <Input
                  id="group_price"
                  type="number"
                  min="0"
                  value={createForm.price}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      price: Number(event.target.value || 0),
                    }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="group_start_date">{t('groups.dialog.start_date_label')}</Label>
                <Input
                  id="group_start_date"
                  type="date"
                  value={createForm.start_date}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, start_date: event.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="group_schedule">{t('groups.dialog.schedule_label')}</Label>
                <Input
                  id="group_schedule"
                  placeholder={t('groups.dialog.schedule_placeholder')}
                  value={createForm.schedule}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, schedule: event.target.value }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label>{t('groups.dialog.status_label')}</Label>
                <Select
                  value={createForm.status}
                  onValueChange={(value: GroupStatus) =>
                    setCreateForm((current) => ({ ...current, status: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('groups.dialog.active')}</SelectItem>
                    <SelectItem value="upcoming">{t('groups.dialog.upcoming')}</SelectItem>
                    <SelectItem value="completed">{t('groups.dialog.completed')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={
                createMutation.isPending ||
                !createForm.name ||
                !createForm.subject_id ||
                !createForm.teacher_id ||
                !createForm.start_date
              }
              onClick={() => {
                createMutation.mutate(createForm, {
                  onSuccess: () => {
                    setIsCreateOpen(false);
                    setCreateForm(initialCreateForm);
                  }
                });
              }}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('common.saving')}
                </>
              ) : (
                t('groups.create')
              )}
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>

      {/* Edit Group Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('groups.dialog.edit_title')}</DialogTitle>
            <DialogDescription>
              {t('groups.dialog.edit_desc', { name: editingGroup?.name })}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit_group_name">{t('groups.dialog.name_label')}</Label>
              <Input
                id="edit_group_name"
                value={editForm.name}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>

            <div className="grid gap-2">
              <Label>{t('groups.dialog.subject_label')}</Label>
              <Select
                value={editForm.subject_id}
                onValueChange={(value) =>
                  setEditForm((current) => ({ ...current, subject_id: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('groups.dialog.subject_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>{t('groups.dialog.teacher_label')}</Label>
              <Select
                value={editForm.teacher_id}
                onValueChange={(value) =>
                  setEditForm((current) => ({ ...current, teacher_id: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('groups.dialog.teacher_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher: User) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit_group_price">{t('groups.dialog.price_label')}</Label>
                <Input
                  id="edit_group_price"
                  type="number"
                  min="0"
                  value={editForm.price}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      price: Number(event.target.value || 0),
                    }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="edit_group_start_date">{t('groups.dialog.start_date_label')}</Label>
                <Input
                  id="edit_group_start_date"
                  type="date"
                  value={editForm.start_date}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, start_date: event.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit_group_schedule">{t('groups.dialog.schedule_label')}</Label>
                <Input
                  id="edit_group_schedule"
                  placeholder={t('groups.dialog.schedule_placeholder')}
                  value={editForm.schedule}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, schedule: event.target.value }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label>{t('groups.dialog.status_label')}</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(value: GroupStatus) =>
                    setEditForm((current) => ({ ...current, status: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('groups.dialog.active')}</SelectItem>
                    <SelectItem value="upcoming">{t('groups.dialog.upcoming')}</SelectItem>
                    <SelectItem value="completed">{t('groups.dialog.completed')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={
                updateMutation.isPending ||
                !editForm.name ||
                !editForm.subject_id ||
                !editForm.teacher_id ||
                !editForm.start_date
              }
              onClick={() => {
                if (!editingGroup) return;
                updateMutation.mutate(
                  { id: editingGroup.id, data: editForm },
                  {
                    onSuccess: () => {
                      setIsEditOpen(false);
                      setEditingGroup(null);
                    },
                  }
                );
              }}
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('common.saving')}
                </>
              ) : (
                t('common.save')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('groups.dialog.delete_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('groups.dialog.delete_desc', { name: deletingGroup?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!deletingGroup) return;
                deleteMutation.mutate(deletingGroup.id, {
                  onSuccess: () => {
                    setIsDeleteOpen(false);
                    setDeletingGroup(null);
                  },
                });
              }}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('common.editing')}
                </>
              ) : (
                t('common.delete')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

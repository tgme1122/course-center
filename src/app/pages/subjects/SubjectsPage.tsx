import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { BookOpen, Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import { formatDate } from '../../../lib/utils';
import { getApiErrorMessage } from '../../../lib/api';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import {
  useSubjectsList,
  useCreateSubject,
  useUpdateSubject,
  useDeleteSubject,
} from '../../../hooks/useSubjects';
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
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Subject } from '../../../types';



export function SubjectsPage() {
  const { t } = useTranslation();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });

  const { data: subjects = [], isLoading, isError, error } = useSubjectsList();

  const createMutation = useCreateSubject();
  const updateMutation = useUpdateSubject();
  const deleteMutation = useDeleteSubject();


  useEffect(() => {
    if (!isError) return;
    toast.error(getApiErrorMessage(error));
  }, [isError, error]);

  const handleEdit = (subject: Subject) => {
    setSelectedSubject(subject);
    setForm({ name: subject.name, description: subject.description || '' });
    setIsEditOpen(true);
  };

  const handleDelete = (subject: Subject) => {
    setSelectedSubject(subject);
    setIsDeleteOpen(true);
  };

  const handleAdd = () => {
    setForm({ name: '', description: '' });
    setIsAddOpen(true);
  };


  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('subjects.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subjects.desc')}</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="h-4 w-4" />
          {t('subjects.add')}
        </Button>

      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5" />
              {t('subjects.all', { count: subjects.length })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : subjects.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('common.not_found')}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {subjects.map((subject, i) => (
                  <motion.div
                    key={subject.id}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.12 + i * 0.04 }}
                    className="rounded-xl border border-border bg-background p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div className="flex gap-0.5">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(subject)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(subject)}>
                          <Trash2 className="h-4 w-4 text-danger" />
                        </Button>
                      </div>

                    </div>
                    <h3 className="font-semibold">{subject.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{subject.description || t('subjects.no_description')}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{t('subjects.created_at', { date: formatDate(subject.created_at) })}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Add Subject Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('subjects.dialog.add_title')}</DialogTitle>
            <DialogDescription>{t('subjects.dialog.add_desc')}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">{t('subjects.dialog.name')}</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder={t('subjects.dialog.name_placeholder')}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">{t('subjects.dialog.description')}</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder={t('subjects.dialog.description_placeholder')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() => {
                createMutation.mutate(form, {
                  onSuccess: () => {
                    setIsAddOpen(false);
                    setForm({ name: '', description: '' });
                  }
                });
              }}
              disabled={createMutation.isPending || !form.name}
            >
              {createMutation.isPending ? t('common.saving') : t('subjects.add')}
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>

      {/* Edit Subject Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('subjects.dialog.edit_title')}</DialogTitle>
            <DialogDescription>{t('subjects.dialog.edit_desc')}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">{t('subjects.dialog.name')}</Label>
              <Input
                id="edit-name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">{t('subjects.dialog.description')}</Label>
              <Textarea
                id="edit-description"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() => {
                if (!selectedSubject) return;
                updateMutation.mutate({ id: selectedSubject.id, data: form }, {
                  onSuccess: () => {
                    setIsEditOpen(false);
                    setSelectedSubject(null);
                  }
                });
              }}
              disabled={updateMutation.isPending || !form.name}
            >
              {updateMutation.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('subjects.dialog.delete_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('subjects.dialog.delete_desc', { name: selectedSubject?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-danger-foreground hover:bg-danger/90"
              onClick={() => {
                if (!selectedSubject) return;
                deleteMutation.mutate(selectedSubject.id, {
                  onSuccess: () => {
                    setIsDeleteOpen(false);
                    setSelectedSubject(null);
                  }
                });
              }}
            >
              {deleteMutation.isPending ? t('common.saving') : t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>

        </AlertDialogContent>
      </AlertDialog>
    </div>

  );
}

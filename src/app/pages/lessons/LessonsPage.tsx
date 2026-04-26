import { useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Calendar, Loader2, Plus } from 'lucide-react';
import { Pagination } from '../../components/ui/pagination';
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
  useLessonsList, 
  useCreateLesson 
} from '../../../hooks/useLessons';
import { useGroupsList } from '../../../hooks/useGroups';
import { formatDate } from '../../../lib/utils';
import { useAuthStore } from '../../../stores/authStore';
import { useTranslation } from 'react-i18next';


export function LessonsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [groupId, setGroupId] = useState('');
  const [lessonDate, setLessonDate] = useState('');
  const [lessonTopic, setLessonTopic] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const { data: lessonsResponse, isLoading } = useLessonsList({ 
      page: currentPage,
      limit: itemsPerPage
  });

  const lessons = lessonsResponse?.items || [];
  const totalCount = lessonsResponse?.total || 0;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const { data: groups = [] } = useGroupsList();

  const createMutation = useCreateLesson();


  if (user?.role !== 'admin') {
    return (
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-semibold tracking-tight">{t('lessons.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('lessons.description_teacher')}
          </p>
        </motion.div>

        <Card>
          <CardContent className="flex flex-col items-start gap-4 p-6">
            <p className="text-sm text-muted-foreground">
              Open your groups to review today&apos;s lessons and attendance.
            </p>
            <Link to="/groups">
              <Button size="sm">Open Groups</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('lessons.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('lessons.description_admin')}
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          {t('lessons.create')}
        </Button>
      </motion.div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4.5 w-4.5" />
            All Lessons ({totalCount})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : lessons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {t('lessons.not_found')}
            </div>
          ) : (
            <div className="space-y-2">
              {lessons.map((lesson, index) => (
                <motion.div
                  key={lesson.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium">{lesson.topic || t('groups.detail.lessons.unspecified_topic')}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {lesson.group?.name || t('common.group')} / {formatDate(lesson.date)}
                    </p>
                  </div>
                  <Link
                    to={`/groups/${lesson.group_id}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Open group
                  </Link>
                </motion.div>
              ))}

              <div className="mt-6 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {t('lessons.showing_of', { count: lessons.length, total: totalCount })}
                </p>
                <Pagination 
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('lessons.dialog.create_title')}</DialogTitle>
            <DialogDescription>
              {t('lessons.dialog.create_desc')}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>Group</Label>
              <Select value={groupId} onValueChange={setGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose group" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="lesson_date">{t('payments.table.date')}</Label>
              <Input
                id="lesson_date"
                type="date"
                value={lessonDate}
                onChange={(event) => setLessonDate(event.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="lesson_topic">{t('lessons.dialog.topic_label')}</Label>
              <Input
                id="lesson_topic"
                value={lessonTopic}
                onChange={(event) => setLessonTopic(event.target.value)}
                placeholder={t('lessons.dialog.topic_placeholder')}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!groupId || !lessonDate || !lessonTopic || createMutation.isPending}
              onClick={() => {
                createMutation.mutate({
                  group_id: groupId,
                  date: lessonDate,
                  topic: lessonTopic,
                }, {
                  onSuccess: () => {
                    setGroupId('');
                    setLessonDate('');
                    setLessonTopic('');
                    setIsCreateDialogOpen(false);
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
                t('lessons.create')
              )}
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>
    </div>
  );
}

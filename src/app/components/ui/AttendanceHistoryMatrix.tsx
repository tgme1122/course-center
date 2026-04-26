import { Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { formatDate } from '../../../lib/utils';
import type { Attendance, Lesson, User } from '../../../types';

interface AttendanceHistoryMatrixProps {
  title: string;
  description: string;
  students: User[];
  lessons: Lesson[];
  attendanceByLessonId: Record<string, Record<string, Attendance | undefined>>;
  emptyLabel: string;
}

function getStatusLabel(status?: string) {
  if (status === 'present') return 'Keldi';
  if (status === 'absent') return 'Kelmadi';
  if (status === 'late') return 'Kechikdi';
  return 'Belgilanmagan';
}

function getStatusClass(status?: string) {
  if (status === 'present') return 'bg-success/10 text-success';
  if (status === 'absent') return 'bg-danger/10 text-danger';
  if (status === 'late') return 'bg-warning/10 text-warning';
  return 'bg-muted text-muted-foreground';
}

export function AttendanceHistoryMatrix({
  title,
  description,
  students,
  lessons,
  attendanceByLessonId,
  emptyLabel,
}: AttendanceHistoryMatrixProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>
        {students.length === 0 || lessons.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {emptyLabel}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 min-w-52 border-b border-border bg-card px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Students
                  </th>
                  {lessons.map((lesson) => (
                    <th
                      key={lesson.id}
                      className="min-w-52 border-b border-border bg-card px-4 py-3 text-left align-top"
                    >
                      <p className="text-xs font-medium">{formatDate(lesson.date)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {lesson.topic || 'Topic not set'}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="transition-colors duration-150 hover:bg-accent/30">
                    <td className="sticky left-0 z-10 border-b border-border/50 bg-background px-4 py-3">
                      <p className="text-sm font-medium">{student.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {student.phone || 'Phone not available'}
                      </p>
                    </td>
                    {lessons.map((lesson) => {
                      const entry = attendanceByLessonId[lesson.id]?.[student.id];
                      return (
                        <td
                          key={`${student.id}-${lesson.id}`}
                          className="border-b border-border/50 px-4 py-3 align-top"
                        >
                          <div className="space-y-2 rounded-xl bg-accent/40 p-3">
                            <span
                              className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-medium transition-colors duration-200 ${getStatusClass(entry?.status)}`}
                            >
                              {getStatusLabel(entry?.status)}
                            </span>
                            <div className="flex flex-col gap-1.5 border-t border-border/20 pt-2 text-[10px] font-bold uppercase tracking-tight">
                              {entry?.grade !== undefined && entry?.grade !== null ? (
                                <div className="flex items-center gap-1.5 text-primary">
                                  <div className="flex h-5 w-5 items-center justify-center rounded-md bg-primary/10">
                                    <Star className="h-3 w-3 fill-current" />
                                  </div>
                                  <span>Baho: {entry.grade}</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-muted-foreground/60 italic font-medium">
                                   <div className="flex h-5 w-5 items-center justify-center rounded-md bg-accent/50">
                                    <span className="text-[10px]">—</span>
                                  </div>
                                  <span>Baho yo'q</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { lessonsService } from '../lib/services/lessons.service';
import { queryKeys } from '../lib/queryKeys';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../lib/api';
import { Lesson } from '../types';

/**
 * Hook for fetching lessons with support for filtering by group
 */
export function useLessonsList(params: { group_id?: string; page?: number; limit?: number }) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.lessons.list(params),
    queryFn: () => lessonsService.getAll(params),
  });
}


/**
 * Hook for fetching a single lesson
 */
export function useLessonDetail(id: string) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.lessons.detail(id),
    queryFn: () => lessonsService.getById(id),
    initialData: () => {
      // Find in any lessons list
      const lists = queryClient.getQueriesData<any>({ queryKey: queryKeys.lessons.lists() });
      for (const [_, data] of lists) {
        const items = Array.isArray(data) ? data : data?.items || [];
        const found = items.find((l: Lesson) => String(l.id) === String(id));
        if (found) return found;
      }
      return undefined;
    }
  });
}

/**
 * Mutation: Create Lesson
 */
export function useCreateLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lessonsService.create,
    onSuccess: (newLesson) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lessons.lists() });
      if (newLesson.group_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.lessons.list({ group_id: newLesson.group_id }) });
      }
      toast.success('Lesson created successfully');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

/**
 * Mutation: Update Lesson
 */
export function useUpdateLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
        lessonsService.update(id, data),
    onMutate: async ({ id, data }) => {
      const lessonId = String(id);
      await queryClient.cancelQueries({ queryKey: queryKeys.lessons.all });
      
      const previousDetail = queryClient.getQueryData(queryKeys.lessons.detail(lessonId));
      
      // Optimistically update detail
      queryClient.setQueryData(queryKeys.lessons.detail(lessonId), (old: any) => ({
        ...old,
        ...data
      }));

      // Optimistically update lists
      queryClient.setQueriesData<any>(
        { queryKey: queryKeys.lessons.lists() },
        (old: any) => {
          if (!old) return old;
          if (Array.isArray(old)) {
            return old.map(l => String(l.id) === lessonId ? { ...l, ...data } : l);
          }
          return {
            ...old,
            items: old.items?.map((l: any) => String(l.id) === lessonId ? { ...l, ...data } : l)
          };
        }
      );

      return { previousDetail };
    },
    onError: (err, variables, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(queryKeys.lessons.detail(String(variables.id)), context.previousDetail);
      }
      toast.error(getApiErrorMessage(err));
    },
    onSettled: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all });
    },
    onSuccess: () => {
      toast.success('Lesson updated successfully');
    }
  });
}

/**
 * Mutation: Delete Lesson
 */
export function useDeleteLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lessonsService.delete,
    onMutate: async (id) => {
      const lessonId = String(id);
      await queryClient.cancelQueries({ queryKey: queryKeys.lessons.all });

      queryClient.setQueriesData<any>(
        { queryKey: queryKeys.lessons.lists() },
        (old: any) => {
          if (!old) return old;
          if (Array.isArray(old)) {
            return old.filter(l => String(l.id) !== lessonId);
          }
          return {
            ...old,
            total: (old.total || 1) - 1,
            items: old.items?.filter((l: any) => String(l.id) !== lessonId)
          };
        }
      );
    },
    onSuccess: () => {
      toast.success('Lesson deleted successfully');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all });
    }
  });
}

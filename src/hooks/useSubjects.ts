import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subjectsService } from '../lib/services/subjects.service';
import { queryKeys } from '../lib/queryKeys';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../lib/api';

/**
 * Hook for fetching all subjects
 */
export function useSubjectsList() {
  return useQuery({
    queryKey: queryKeys.subjects.all,
    queryFn: subjectsService.getAll,
    staleTime: 1000 * 60 * 30, // Subjects change very rarely
  });
}

/**
 * Mutation: Create Subject
 */
export function useCreateSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: subjectsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all });
      toast.success('Subject created successfully');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

/**
 * Mutation: Update Subject
 */
export function useUpdateSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: any }) => 
      subjectsService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all });
      toast.success('Subject updated successfully');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

/**
 * Mutation: Delete Subject
 */
export function useDeleteSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: subjectsService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all });
      toast.success('Subject deleted successfully');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

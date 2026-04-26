import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsService } from '../lib/services/groups.service';
import { queryKeys } from '../lib/queryKeys';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../lib/api';
import { Group } from '../types';

/**
 * Hook for fetching groups with hydrated student counts
 */
export function useGroupsList() {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.groups.lists(),
    queryFn: async () => {
      const allGroups = await groupsService.getAll();
      
      // Fetch students for all groups in parallel to hydrate student_count
      const hydratedGroups = await Promise.all(
        allGroups.map(async (group) => {
          try {
            const students = await groupsService.getStudents(group.id);
            return { ...group, student_count: students.length };
          } catch {
            return { ...group, student_count: 0 };
          }
        })
      );
      
      return hydratedGroups;
    }
  });
}


/**
 * Hook for fetching a single group detail
 */
export function useGroupDetail(id: string) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.groups.detail(id),
    queryFn: async () => {
      const group = await groupsService.getById(id);
      const students = await groupsService.getStudents(id).catch(() => []);
      return { ...group, students, student_count: students.length };
    },
    initialData: () => {
      const groups = queryClient.getQueryData<Group[]>(queryKeys.groups.lists());
      return groups?.find(g => String(g.id) === String(id));
    },
  });
}

/**
 * Mutation: Create Group
 */
export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: groupsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.lists() });
      toast.success('Group created successfully');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

/**
 * Mutation: Update Group
 */
export function useUpdateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      groupsService.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.groups.all });
      const previousGroups = queryClient.getQueryData(queryKeys.groups.lists());
      
      // Optimistically update list
      queryClient.setQueryData(queryKeys.groups.lists(), (old: any) => 
        old?.map((g: any) => String(g.id) === String(id) ? { ...g, ...data } : g)
      );

      return { previousGroups };
    },
    onError: (err, __, context) => {
      if (context?.previousGroups) {
        queryClient.setQueryData(queryKeys.groups.lists(), context.previousGroups);
      }
      toast.error(getApiErrorMessage(err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
    },
    onSuccess: () => {
      toast.success('Group updated successfully');
    }
  });
}

/**
 * Mutation: Delete Group
 */
export function useDeleteGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => groupsService.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.groups.all });
      const previousGroups = queryClient.getQueryData(queryKeys.groups.lists());

      queryClient.setQueryData(queryKeys.groups.lists(), (old: any) =>
        old?.filter((g: any) => String(g.id) !== String(id))
      );

      return { previousGroups };
    },
    onError: (err, _, context) => {
      if (context?.previousGroups) {
        queryClient.setQueryData(queryKeys.groups.lists(), context.previousGroups);
      }
      toast.error(getApiErrorMessage(err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
    },
    onSuccess: () => {
      toast.success('Group deleted successfully');
    },
  });
}

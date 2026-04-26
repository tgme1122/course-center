import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersService } from '../lib/services/users.service';
import { queryKeys } from '../lib/queryKeys';
import { User } from '../types';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../lib/api';

/**
 * Hook for fetching paginated users list
 */
export function useUsersList(params: { role?: string; status?: string; page?: number; limit?: number }) {
  const queryKey = queryKeys.users.list(params);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey,
    queryFn: () => usersService.getAll(params),
    placeholderData: (previousData) => previousData, // keep previous data while fetching next page
  });

  // Prefetch next page
  const nextPage = (params.page ?? 1) + 1;
  const hasMore = query.data && (params.page ?? 1) * (params.limit ?? 15) < query.data.total;
  
  if (hasMore) {
    const nextParams = { ...params, page: nextPage };
    queryClient.prefetchQuery({
      queryKey: queryKeys.users.list(nextParams),
      queryFn: () => usersService.getAll(nextParams),
    });
  }

  return query;
}

/**
 * Hook for fetching a single user detail
 */
export function useUserDetail(id: string) {
  const queryClient = useQueryClient();
  
  return useQuery({
    queryKey: queryKeys.users.detail(id),
    queryFn: () => usersService.getById(id),
    // Use data from list as initial value if available
    initialData: () => {
      // Search through all cached user lists to find this user
      const lists = queryClient.getQueriesData<{ items: User[] }>({ 
        queryKey: queryKeys.users.lists() 
      });
      
      for (const [_, data] of lists) {
        const found = data?.items?.find(u => String(u.id) === String(id));
        if (found) return found;
      }
      return undefined;
    },
    initialDataUpdatedAt: () => 
        queryClient.getQueryState(queryKeys.users.lists())?.dataUpdatedAt,
  });
}

/**
 * Mutation: Create User
 */
export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersService.create,
    onSuccess: (newUser) => {
      // Invalidate all lists to ensure consistency
      queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
      toast.success('User created successfully');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

/**
 * Mutation: Update User (with Optimistic Updates)
 */
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string | number; patch: Partial<User> }) => 
        usersService.update(id, patch),
    
    // 1. When mutate is called:
    onMutate: async ({ id, patch }) => {
      const userId = String(id);
      
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.users.all });

      // Snapshot previous values
      const previousDetail = queryClient.getQueryData(queryKeys.users.detail(userId));
      
      // Snapshot lists (this is harder because there are multiple keys)
      // For simplicity, we just snapshot the lists we encounter
      
      // 2. Optimistically update the detail
      if (previousDetail) {
        queryClient.setQueryData(queryKeys.users.detail(userId), (old: any) => ({
          ...old,
          ...patch
        }));
      }

      // 3. Optimistically update lists
      queryClient.setQueriesData<{ items: User[] }>(
        { queryKey: queryKeys.users.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map(u => String(u.id) === userId ? { ...u, ...patch } : u)
          };
        }
      );

      return { previousDetail };
    },

    // 4. If mutation fails, roll back
    onError: (err, variables, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(
          queryKeys.users.detail(String(variables.id)), 
          context.previousDetail
        );
      }
      // Re-invalidate to be safe
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.error(getApiErrorMessage(err));
    },

    // 5. Always refetch after error or success:
    onSettled: (data) => {
      if (data) {
        queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(String(data.id)) });
        queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
      }
    },
    
    onSuccess: () => {
      toast.success('User updated successfully');
    }
  });
}

/**
 * Mutation: Delete User
 */
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersService.delete,
    
    onMutate: async (id) => {
      const userId = String(id);
      await queryClient.cancelQueries({ queryKey: queryKeys.users.all });

      // Optimistically remove from lists
      queryClient.setQueriesData<{ total: number; items: User[] }>(
        { queryKey: queryKeys.users.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            total: old.total - 1,
            items: old.items.filter(u => String(u.id) !== userId)
          };
        }
      );
    },
    
    onSuccess: () => {
      toast.success('User deleted successfully');
    },
    
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    }
  });
}

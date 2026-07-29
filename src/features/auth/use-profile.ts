import { useMutation, useQuery } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/auth-context';
import { queryClient, queryKeys } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';

export function useProfile() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const userId = useUserId();
  return useMutation({
    mutationFn: async (update: { display_name?: string; avatar_url?: string | null }) => {
      const { error } = await supabase.from('profiles').update(update).eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      // Names/avatars may appear in every group's member list.
      queryClient.invalidateQueries({ queryKey: ['group-members'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups });
    },
  });
}

import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient, queryKeys } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

export type EventComment = Tables<'event_comments'> & {
  profiles: Pick<Tables<'profiles'>, 'id' | 'display_name' | 'avatar_url'>;
};

export function useEventComments(eventId: string) {
  return useQuery({
    queryKey: queryKeys.eventComments(eventId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_comments')
        .select('*, profiles(id, display_name, avatar_url)')
        .eq('event_id', eventId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as EventComment[];
    },
  });
}

export function useAddComment(eventId: string) {
  return useMutation({
    mutationFn: async (content: string) => {
      const { data, error } = await supabase
        .from('event_comments')
        .insert({ event_id: eventId, content: content.trim() })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.eventComments(eventId) });
    },
  });
}

export function useUpdateComment(eventId: string) {
  return useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const { data, error } = await supabase
        .from('event_comments')
        .update({ content: content.trim() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.eventComments(eventId) });
    },
  });
}

export function useDeleteComment(eventId: string) {
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('event_comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.eventComments(eventId) });
    },
  });
}

import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryClient, queryKeys } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

export { countMembersDoneVoting } from './vote-progress';

export type Vote = Tables<'votes'>;

/** All votes for an event (joined through its options). */
export function useEventVotes(eventId: string) {
  return useQuery({
    queryKey: queryKeys.eventVotes(eventId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('votes')
        .select('*, event_date_options!inner(event_id)')
        .eq('event_date_options.event_id', eventId);
      if (error) throw error;
      return data as (Vote & { event_date_options: { event_id: string } })[];
    },
  });
}

export function useCastVote(eventId: string) {
  return useMutation({
    mutationFn: async (input: { optionId: string; value: boolean; comment?: string }) => {
      const { error } = await supabase
        .from('votes')
        .upsert(
          {
            option_id: input.optionId,
            value: input.value,
            comment: input.comment?.trim() || null,
          },
          { onConflict: 'option_id,user_id' },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.eventVotes(eventId) });
    },
  });
}

/**
 * Live updates: refetch votes/comments when anyone changes them and refetch
 * the event when its status changes (e.g. the backend confirms it). RLS scopes
 * what the subscription can see; we simply invalidate on every relevant change.
 */
export function useEventRealtime(eventId: string) {
  useEffect(() => {
    const channel = supabase
      .channel(`event-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'votes' },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.eventVotes(eventId) });
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_comments' },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.eventComments(eventId) });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'events', filter: `id=eq.${eventId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.event(eventId) });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId]);
}

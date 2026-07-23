import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient, queryKeys } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

export type EventWithOptions = Tables<'events'> & {
  event_date_options: Tables<'event_date_options'>[];
};

export interface NewDateOption {
  start_date: string;
  end_date: string;
}

export function useGroupEvents(groupId: string) {
  return useQuery({
    queryKey: queryKeys.groupEvents(groupId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*, event_date_options(*)')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as EventWithOptions[];
    },
  });
}

export function useEvent(eventId: string) {
  return useQuery({
    queryKey: queryKeys.event(eventId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*, event_date_options(*)')
        .eq('id', eventId)
        .single();
      if (error) throw error;
      const event = data as EventWithOptions;
      event.event_date_options.sort((a, b) => a.position - b.position);
      return event;
    },
  });
}

export function useCreateEvent(groupId: string) {
  return useMutation({
    mutationFn: async (input: {
      title: string;
      description: string | null;
      emoji: string;
      voting_deadline: string | null;
      options: NewDateOption[];
    }) => {
      const { options, ...eventInput } = input;
      const { data: event, error } = await supabase
        .from('events')
        .insert({ ...eventInput, group_id: groupId })
        .select()
        .single();
      if (error) throw error;

      const { error: optionsError } = await supabase.from('event_date_options').insert(
        options.map((option, index) => ({
          event_id: event.id,
          start_date: option.start_date,
          end_date: option.end_date,
          position: index,
        })),
      );
      if (optionsError) {
        // Leave no half-created proposal behind if the options failed.
        await supabase.from('events').update({ status: 'cancelled' }).eq('id', event.id);
        throw optionsError;
      }
      return event;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groupEvents(groupId) });
    },
  });
}

export function useCancelEvent(eventId: string, groupId: string | undefined) {
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('events')
        .update({ status: 'cancelled' })
        .eq('id', eventId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.event(eventId) });
      if (groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.groupEvents(groupId) });
      }
    },
  });
}

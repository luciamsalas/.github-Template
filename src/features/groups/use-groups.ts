import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient, queryKeys } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

export type GroupWithCount = Tables<'groups'> & { group_members: { count: number }[] };

export type GroupMember = Tables<'group_members'> & {
  profiles: Pick<Tables<'profiles'>, 'id' | 'display_name' | 'avatar_url'>;
};

export function useGroups() {
  return useQuery({
    queryKey: queryKeys.groups,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('*, group_members(count)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as GroupWithCount[];
    },
  });
}

export function useGroup(groupId: string) {
  return useQuery({
    queryKey: queryKeys.group(groupId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useGroupMembers(groupId: string) {
  return useQuery({
    queryKey: queryKeys.groupMembers(groupId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_members')
        .select('*, profiles(id, display_name, avatar_url)')
        .eq('group_id', groupId)
        .order('joined_at');
      if (error) throw error;
      return data as GroupMember[];
    },
  });
}

export function useCreateGroup() {
  return useMutation({
    mutationFn: async (input: { name: string; emoji: string }) => {
      const { data, error } = await supabase.from('groups').insert(input).select().single();
      if (error) {
        console.error('Create group error', { error, input });
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups });
    },
  });
}

export function useJoinGroup() {
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('join_group_by_code', {
        code: code.trim().toLowerCase(),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups });
    },
  });
}

export function useRemoveMember(groupId: string) {
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groupMembers(groupId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups });
    },
  });
}

export function useDeleteGroup() {
  return useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase.from('groups').delete().eq('id', groupId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groups });
    },
  });
}

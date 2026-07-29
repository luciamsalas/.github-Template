import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 2,
    },
  },
});

/** Central place for query keys so invalidations stay consistent. */
export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  groups: ['groups'] as const,
  group: (groupId: string) => ['group', groupId] as const,
  groupMembers: (groupId: string) => ['group-members', groupId] as const,
  groupEvents: (groupId: string) => ['group-events', groupId] as const,
  event: (eventId: string) => ['event', eventId] as const,
  eventVotes: (eventId: string) => ['event-votes', eventId] as const,
  eventComments: (eventId: string) => ['event-comments', eventId] as const,
};

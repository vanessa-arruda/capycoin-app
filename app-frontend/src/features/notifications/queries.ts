import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, call } from '@/api/client';
import { useSignedIn } from '@/session/session';

export const notificationKeys = {
  all: (hid: string) => ['notifications', hid] as const,
  unread: (hid: string) => ['notifications', hid, 'unread'] as const,
};

export function useNotifications() {
  const { household } = useSignedIn();
  return useInfiniteQuery({
    queryKey: notificationKeys.all(household.id),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      call(
        api.GET('/notifications', {
          params: { query: { household_id: household.id, ...(pageParam ? { before: pageParam } : {}) } },
        }),
      ),
    getNextPageParam: (page) => page.next_before,
  });
}

/** How many unread notifications, up to 50. */
export function useUnreadCount(): number {
  const { household } = useSignedIn();
  const query = useQuery({
    queryKey: notificationKeys.unread(household.id),
    queryFn: () =>
      call(api.GET('/notifications', { params: { query: { household_id: household.id, unread: true } } })),
    refetchInterval: 60_000,
  });
  return query.data?.items.length ?? 0;
}

export function useMarkRead() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all(household.id) });
  const one = useMutation({
    mutationFn: (id: string) =>
      call(api.POST('/notifications/{notification_id}/read', { params: { path: { notification_id: id } } })),
    onSuccess: refresh,
  });
  const all = useMutation({
    mutationFn: () => call(api.POST('/notifications/read-all', { body: { household_id: household.id } })),
    onSuccess: refresh,
  });
  return { one, all };
}

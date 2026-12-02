import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api, call } from '@/api/client';
import { useSignedIn } from '@/session/session';

/** Query keys for the kid's data in a household. */
export const kidKeys = {
  all: (hid: string) => ['kid', hid] as const,
  wallet: (hid: string) => ['kid', hid, 'wallet'] as const,
  tasks: (hid: string) => ['kid', hid, 'tasks'] as const,
  task: (hid: string, taskId: string) => ['kid', hid, 'tasks', taskId] as const,
  prizes: (hid: string) => ['kid', hid, 'prizes'] as const,
  pendingClaims: (hid: string) => ['kid', hid, 'claims', 'pending'] as const,
  transactions: (hid: string) => ['kid', hid, 'transactions'] as const,
};

const inHousehold = (hid: string) => ({ params: { path: { household_id: hid } } });

export function useWallet() {
  const { household } = useSignedIn();
  return useQuery({
    queryKey: kidKeys.wallet(household.id),
    queryFn: () => call(api.GET('/households/{household_id}/me/wallet', inHousehold(household.id))),
  });
}

export function useKidTasks() {
  const { household } = useSignedIn();
  return useQuery({
    queryKey: kidKeys.tasks(household.id),
    queryFn: () => call(api.GET('/households/{household_id}/me/tasks', inHousehold(household.id))),
  });
}

export function useKidTask(taskId: string) {
  const { household } = useSignedIn();
  return useQuery({
    queryKey: kidKeys.task(household.id, taskId),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/me/tasks/{task_id}', {
          params: { path: { household_id: household.id, task_id: taskId } },
        }),
      ),
  });
}

export function useStorePrizes() {
  const { household } = useSignedIn();
  return useQuery({
    queryKey: kidKeys.prizes(household.id),
    queryFn: () => call(api.GET('/households/{household_id}/me/prizes', inHousehold(household.id))),
  });
}

export function usePendingClaims() {
  const { household } = useSignedIn();
  return useQuery({
    queryKey: kidKeys.pendingClaims(household.id),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/me/prize-claims', {
          params: { path: { household_id: household.id }, query: { status: 'pending' } },
        }),
      ),
  });
}

export function useKidTransactions() {
  const { household } = useSignedIn();
  return useInfiniteQuery({
    queryKey: kidKeys.transactions(household.id),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      call(
        api.GET('/households/{household_id}/me/transactions', {
          params: {
            path: { household_id: household.id },
            query: pageParam ? { before: pageParam } : {},
          },
        }),
      ),
    getNextPageParam: (page) => page.next_before,
  });
}

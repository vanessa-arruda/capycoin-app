import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api, call, type Schemas } from '@/api/client';
import { useSignedIn } from '@/session/session';

export type Kid = Schemas['KidResponse'];
export type Task = Schemas['TaskResponse'];
export type Prize = Schemas['PrizeResponse'];
export type Submission = Schemas['SubmissionResponse'];
export type Claim = Schemas['ClaimResponse'];
export type Member = Schemas['MemberResponse'];
export type Invitation = Schemas['InvitationResponse'];

/**
 * Query keys for a parent's view of a household. Everything under
 * parentKeys.all(hid) is refreshed after a change that touches coins.
 */
export const parentKeys = {
  all: (hid: string) => ['parent', hid] as const,
  kids: (hid: string) => ['parent', hid, 'kids'] as const,
  kid: (hid: string, kidId: string) => ['parent', hid, 'kids', kidId] as const,
  kidTransactions: (hid: string, kidId: string) => ['parent', hid, 'kids', kidId, 'transactions'] as const,
  transactions: (hid: string, filters: object) => ['parent', hid, 'transactions', filters] as const,
  tasks: (hid: string, archived: boolean) => ['parent', hid, 'tasks', { archived }] as const,
  task: (hid: string, taskId: string) => ['parent', hid, 'task', taskId] as const,
  prizes: (hid: string, archived: boolean) => ['parent', hid, 'prizes', { archived }] as const,
  submissions: (hid: string) => ['parent', hid, 'submissions'] as const,
  submission: (hid: string, id: string) => ['parent', hid, 'submissions', id] as const,
  claims: (hid: string) => ['parent', hid, 'claims'] as const,
  claim: (hid: string, id: string) => ['parent', hid, 'claims', id] as const,
  members: (hid: string) => ['parent', hid, 'members'] as const,
  invitations: (hid: string) => ['parent', hid, 'invitations'] as const,
  household: (hid: string) => ['parent', hid, 'household'] as const,
};

function useHid() {
  return useSignedIn().household.id;
}

const path = (hid: string) => ({ path: { household_id: hid } });

export function useKids() {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.kids(hid),
    queryFn: () => call(api.GET('/households/{household_id}/kids', { params: path(hid) })),
  });
}

export function useKid(kidId: string) {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.kid(hid, kidId),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/kids/{kid_id}', {
          params: { path: { household_id: hid, kid_id: kidId } },
        }),
      ),
  });
}

export function useKidTransactions(kidId: string) {
  const hid = useHid();
  return useInfiniteQuery({
    queryKey: parentKeys.kidTransactions(hid, kidId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      call(
        api.GET('/households/{household_id}/kids/{kid_id}/transactions', {
          params: {
            path: { household_id: hid, kid_id: kidId },
            query: pageParam ? { before: pageParam } : {},
          },
        }),
      ),
    getNextPageParam: (page) => page.next_before,
  });
}

export type TransactionFilters = {
  kid_id?: string;
  kind?: Schemas['CreditTransactionKind'];
};

export function useHouseholdTransactions(filters: TransactionFilters) {
  const hid = useHid();
  return useInfiniteQuery({
    queryKey: parentKeys.transactions(hid, filters),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      call(
        api.GET('/households/{household_id}/transactions', {
          params: { path: { household_id: hid }, query: { ...filters, ...(pageParam ? { before: pageParam } : {}) } },
        }),
      ),
    getNextPageParam: (page) => page.next_before,
  });
}

export function useTasks(archived = false) {
  const hid = useHid();
  return useInfiniteQuery({
    queryKey: parentKeys.tasks(hid, archived),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      call(
        api.GET('/households/{household_id}/tasks', {
          params: { path: { household_id: hid }, query: { archived, ...(pageParam ? { before: pageParam } : {}) } },
        }),
      ),
    getNextPageParam: (page) => page.next_before,
  });
}

export function useTask(taskId: string) {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.task(hid, taskId),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/tasks/{task_id}', {
          params: { path: { household_id: hid, task_id: taskId } },
        }),
      ),
  });
}

export function usePrizes(archived = false) {
  const hid = useHid();
  return useInfiniteQuery({
    queryKey: parentKeys.prizes(hid, archived),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      call(
        api.GET('/households/{household_id}/prizes', {
          params: { path: { household_id: hid }, query: { archived, ...(pageParam ? { before: pageParam } : {}) } },
        }),
      ),
    getNextPageParam: (page) => page.next_before,
  });
}

/** Pending task submissions (first page, up to 50). */
export function usePendingSubmissions() {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.submissions(hid),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/task-submissions', {
          params: { path: { household_id: hid }, query: { status: 'pending' } },
        }),
      ),
  });
}

/** Pending prize claims (first page, up to 50). */
export function usePendingClaims() {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.claims(hid),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/prize-claims', {
          params: { path: { household_id: hid }, query: { status: 'pending' } },
        }),
      ),
  });
}

export function useSubmission(id: string) {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.submission(hid, id),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/task-submissions/{submission_id}', {
          params: { path: { household_id: hid, submission_id: id } },
        }),
      ),
  });
}

export function useClaim(id: string) {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.claim(hid, id),
    queryFn: () =>
      call(
        api.GET('/households/{household_id}/prize-claims/{claim_id}', {
          params: { path: { household_id: hid, claim_id: id } },
        }),
      ),
  });
}

export function useMembers() {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.members(hid),
    queryFn: () => call(api.GET('/households/{household_id}/members', { params: path(hid) })),
  });
}

export function useInvitations(enabled: boolean) {
  const hid = useHid();
  return useQuery({
    queryKey: parentKeys.invitations(hid),
    queryFn: () => call(api.GET('/households/{household_id}/invitations', { params: path(hid) })),
    enabled,
  });
}

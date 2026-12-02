import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api, call } from '@/api/client';
import { notificationKeys } from '@/features/notifications/queries';
import { coins } from '@/lib/format';
import { useSignedIn } from '@/session/session';

import { type Claim, type Kid, parentKeys, type Submission } from './queries';

export type ReviewKind = 'submission' | 'claim';
export type Decision = 'approve' | 'deny';

type Vars = { kind: ReviewKind; id: string; decision: Decision; note?: string };

function send(hid: string, { kind, id, decision, note }: Vars): Promise<Submission | Claim> {
  const body = note?.trim() ? { note: note.trim() } : undefined;
  if (kind === 'submission') {
    const params = { path: { household_id: hid, submission_id: id } };
    return call(
      decision === 'approve'
        ? api.POST('/households/{household_id}/task-submissions/{submission_id}/approve', { params, body })
        : api.POST('/households/{household_id}/task-submissions/{submission_id}/deny', { params, body }),
    );
  }
  const params = { path: { household_id: hid, claim_id: id } };
  return call(
    decision === 'approve'
      ? api.POST('/households/{household_id}/prize-claims/{claim_id}/approve', { params, body })
      : api.POST('/households/{household_id}/prize-claims/{claim_id}/deny', { params, body }),
  );
}

/** Approve or deny a task submission or a prize claim. */
export function useReviewDecision() {
  const hid = useSignedIn().household.id;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: Vars) => send(hid, vars),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: parentKeys.all(hid) });
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all(hid) });
    },
  });
}

/** A claim's cost is already set aside, so it can be paid while available is not below 0. */
export function blockedText(kid: Kid | undefined): string | null {
  if (!kid || kid.available >= 0) return null;
  return `${kid.display_name} needs ${-kid.available} more coins. Deny it, or add coins first.`;
}

export function proofText(submission: Submission): string {
  if (submission.has_photo && submission.note) return 'Photo and a note';
  if (submission.has_photo) return 'Photo';
  if (submission.note) return 'A note';
  return '';
}

export function claimCoinsText(claim: Claim, kid: Kid | undefined): string {
  if (!kid) return '';
  const name = kid.display_name;
  if (kid.available < 0) return `${name} has ${coins(kid.balance)}`;
  return `${name} has ${kid.balance}, so ${kid.balance - claim.cost} left after`;
}

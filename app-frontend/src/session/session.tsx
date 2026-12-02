import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useState } from 'react';

import { api, call, setApiToken, setUnauthorizedHandler, type Schemas } from '@/api/client';

import { tokenStorage } from './token-storage';

export type User = Schemas['UserResponse'];
export type MyHousehold = Schemas['MyHouseholdResponse'];

type Session =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error'; message: string; retry: () => void }
  | {
      status: 'signed-in';
      user: User;
      households: MyHousehold[];
      // The household the app shows. A parent in several uses the first one for
      // now; a kid belongs to one.
      household: MyHousehold | null;
    };

type SessionContext = {
  session: Session;
  signIn: (result: Schemas['SessionResponse']) => Promise<void>;
  signOut: () => Promise<void>;
  // Drop everything kept for the account, after it was deleted.
  forget: () => Promise<void>;
};

const Context = createContext<SessionContext | null>(null);

export const meKey = ['me'] as const;
export const householdsKey = ['me', 'households'] as const;

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null | undefined>(undefined);

  const forget = useCallback(async () => {
    setApiToken(null);
    setToken(null);
    queryClient.clear();
    await tokenStorage.clear();
  }, [queryClient]);

  useEffect(() => {
    tokenStorage
      .get()
      .catch(() => null)
      .then((stored) => {
        setApiToken(stored);
        setToken(stored);
      });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void forget());
  }, [forget]);

  const me = useQuery({
    queryKey: meKey,
    queryFn: () => call(api.GET('/me')),
    enabled: !!token,
    staleTime: Infinity,
  });
  const households = useQuery({
    queryKey: householdsKey,
    queryFn: () => call(api.GET('/me/households')),
    enabled: !!token,
  });

  const signIn = useCallback(
    async (result: Schemas['SessionResponse']) => {
      queryClient.clear();
      queryClient.setQueryData(meKey, result.user);
      setApiToken(result.token);
      setToken(result.token);
      await tokenStorage.set(result.token);
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await call(api.POST('/auth/logout')).catch(() => undefined);
    await forget();
  }, [forget]);

  const session = useMemo((): Session => {
    if (token === undefined) return { status: 'loading' };
    if (token === null) return { status: 'signed-out' };
    const failed = me.error ?? households.error;
    if (failed && (!me.data || !households.data)) {
      // A 401 signs out; other failures keep the token so a retry can recover.
      return {
        status: 'error',
        message: failed.message,
        retry: () => {
          void me.refetch();
          void households.refetch();
        },
      };
    }
    if (!me.data || !households.data) return { status: 'loading' };
    return {
      status: 'signed-in',
      user: me.data,
      households: households.data,
      household: households.data[0] ?? null,
    };
  }, [token, me, households]);

  const value = useMemo(
    () => ({ session, signIn, signOut, forget }),
    [session, signIn, signOut, forget],
  );
  return <Context value={value}>{children}</Context>;
}

export function useSession(): SessionContext {
  const value = use(Context);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

/** The signed-in user and household. Only for screens behind the role guards. */
export function useSignedIn() {
  const { session } = useSession();
  if (session.status !== 'signed-in' || !session.household) {
    throw new Error('useSignedIn needs a signed-in user with a household');
  }
  return { user: session.user, household: session.household };
}

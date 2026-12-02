const KEY = 'capycoin.session';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const tokenStorage = {
  get: async () => storage()?.getItem(KEY) ?? null,
  set: async (value: string) => storage()?.setItem(KEY, value),
  clear: async () => storage()?.removeItem(KEY),
};

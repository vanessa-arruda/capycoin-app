import createClient, { type Middleware } from 'openapi-fetch';

import type { components, paths } from './schema';

export type Schemas = components['schemas'];

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

/** An error response from the API, with the message from its `detail`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export function setApiToken(value: string | null) {
  token = value;
}

/** Called when a request with a session token gets 401: the session ended. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

const auth: Middleware = {
  onRequest({ request }) {
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  },
  onResponse({ request, response }) {
    if (response.status === 401 && request.headers.has('Authorization')) onUnauthorized();
    return response;
  },
};

export const api = createClient<paths>({ baseUrl: API_URL });
api.use(auth);

function message(error: unknown): string {
  const detail = (error as { detail?: unknown } | undefined)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    const field = detail[0].loc?.at(-1);
    const text = String(detail[0].msg).replace(/^Value error, /, '');
    return field && typeof field === 'string' ? `${field.replace(/_/g, ' ')}: ${text}` : text;
  }
  return 'Something went wrong. Try again.';
}

/** Return the data of an openapi-fetch result, or throw an ApiError. */
export async function call<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result;
  try {
    result = await request;
  } catch {
    throw new ApiError(0, 'Cannot reach Capycoin. Check your connection.');
  }
  if (!result.response.ok) throw new ApiError(result.response.status, message(result.error));
  return result.data as T;
}

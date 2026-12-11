import { useSyncExternalStore } from 'react';
import { ApiError, request, setCSRFToken } from './client';
import type { AccountProfile, AuthSessionResponse, LoginInput, LoginResponse, UpdateAccountBioInput } from './types';

type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error' }
  | { status: 'signed-in'; session: AuthSessionResponse };

let current: AuthState = { status: 'loading' };
const listeners = new Set<() => void>();

function publish(state: AuthState) {
  current = state;
  setCSRFToken(state.status === 'signed-in' ? state.session.csrf_token : '');
  listeners.forEach((listener) => listener());
}

export function acceptSession(session: AuthSessionResponse | null) {
  publish(session ? { status: 'signed-in', session } : { status: 'signed-out' });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useAuthState() {
  return useSyncExternalStore(subscribe, () => current);
}

export function useAuthSession() {
  const state = useAuthState();
  if (state.status === 'loading') return undefined;
  return state.status === 'signed-in' ? state.session : null;
}

export const login = (input: LoginInput) => request<LoginResponse>('/auth/login', { method: 'POST', body: input });

export async function logout() {
  await request<void>('/auth/logout', { method: 'POST' });
  acceptSession(null);
}

export async function restoreSession(signal?: AbortSignal) {
  if (current.status === 'signed-in' || current.status === 'signed-out') return;
  const pending: AuthState = { status: 'loading' };
  publish(pending);

  try {
    const session = await request<AuthSessionResponse>('/auth/me', { signal });
    // A newer restore, login, or logout takes precedence over this response.
    if (!signal?.aborted && current === pending) acceptSession(session);
  } catch (error) {
    if (signal?.aborted || current !== pending) return;
    publish({ status: error instanceof ApiError && error.status === 401 ? 'signed-out' : 'error' });
  }
}

export async function getAccountProfile(session: AuthSessionResponse, signal: AbortSignal) {
  const isCurrentSession = () => current.status === 'signed-in' && current.session === session;

  try {
    const profile = await request<AccountProfile>('/me/profile', { signal });
    if (signal.aborted || !isCurrentSession()) return null;
    if (profile.public_id === session.user.public_id) return profile;

    // The session cookie may have changed in another tab since /auth/me.
    publish({ status: 'loading' });
    void restoreSession();
    return null;
  } catch (error) {
    if (signal.aborted || !isCurrentSession()) return null;
    if (error instanceof ApiError && error.status === 401) {
      acceptSession(null);
      return null;
    }
    throw error;
  }
}

export function updateAccountBio(bio: string, idempotencyKey: string = crypto.randomUUID()) {
  const body: UpdateAccountBioInput = { bio };
  return request<AccountProfile>('/me/profile', {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body,
  });
}

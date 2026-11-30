
'use client';

import { useCallback, useSyncExternalStore } from 'react';

const SESSION_EVENT = 'admin-session-change';
const TOKEN_KEY = 'admin_token';

const subscribe = (callback: () => void) => {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener('storage', callback);

  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
};

const getSnapshot = () => {
  return Boolean(sessionStorage.getItem(TOKEN_KEY));
};

const getServerSnapshot = () => false;

export default function useAdminSession() {
  const isAuthenticated = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    return token
      ? { Authorization: `Bearer ${token}` }
      : {};
  }, []);

  const loginSession = useCallback((token: string) => {
    sessionStorage.setItem(TOKEN_KEY, token);
    window.dispatchEvent(new Event(SESSION_EVENT));
  }, []);

  const logoutSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event(SESSION_EVENT));
  }, []);

  return {
    isAuthenticated,
    getAuthHeaders,
    loginSession,
    logoutSession,
  };
}

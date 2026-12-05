
'use client';

import { useSyncExternalStore } from 'react';
import { User } from '@/types/auth';

export interface StoredUser extends User { }

const USER_KEY = 'bem_track_user';

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => { };

  window.addEventListener('storage', callback);
  window.addEventListener('bem_track_user_changed', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('bem_track_user_changed', callback);
  };
}

let cachedRaw: string | null | undefined = undefined;
let cachedUser: StoredUser | null = null;

function getSnapshot(): StoredUser | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = localStorage.getItem(USER_KEY);

    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedUser = raw ? JSON.parse(raw) as StoredUser : null;
    }
  } catch {
    cachedRaw = null;
    cachedUser = null;
  }

  return cachedUser;
}

function getServerSnapshot(): StoredUser | null {
  return null;
}

export function useCurrentUser(): StoredUser | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

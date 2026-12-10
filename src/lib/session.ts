"use client";

import { useEffect, useState } from "react";
import type { User } from "@/domain/types";
import { repository } from "./repository";

/**
 * Demo session stored in localStorage. NOT secure: a real backend
 * (e.g. Supabase Auth) replaces this before any real student data exists.
 */
const KEY = "coach-app:session";

export function saveSession(userId: string) {
  try {
    localStorage.setItem(KEY, userId);
  } catch {
    /* storage unavailable: session lasts only for this page */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Returns `undefined` while loading, `null` when signed out. */
export function useSession(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    let id: string | null = null;
    try {
      id = localStorage.getItem(KEY);
    } catch {
      id = null;
    }
    setUser(id ? repository.getUser(id) : null);
  }, []);
  return user;
}

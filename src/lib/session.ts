"use client";

import { useEffect, useState } from "react";
import type { User } from "@/domain/types";
import { repository } from "./repository";

/** Returns `undefined` while loading, `null` when signed out. */
export function useSession(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    repository
      .currentUser()
      .catch(() => null)
      .then((u) => alive && setUser(u));
    return () => {
      alive = false;
    };
  }, []);
  return user;
}

export type AsyncState<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

/** Runs a repository query once per key change. */
export function useQuery<T>(load: () => Promise<T>, key: string): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    setState({ status: "loading" });
    load()
      .then((data) => alive && setState({ status: "ready", data }))
      .catch(() => alive && setState({ status: "error" }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

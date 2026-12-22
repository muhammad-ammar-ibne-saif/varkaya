"use client";

import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from "react";
import { api, errorText } from "./api";

export interface Loaded<T> {
  data: T | null;
  setData: Dispatch<SetStateAction<T | null>>;
  error: string;
  loading: boolean;
  reload: () => Promise<void>;
}

/** Loads a path and again whenever it changes. Old data stays visible meanwhile, so lists do not flicker. */
export function useLoad<T>(path: string | null): Loaded<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!!path);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const request = ++latest.current;
    setLoading(true);
    try {
      const result = await api<T>(path);
      // A slow answer to an earlier search must not replace a newer one.
      if (request !== latest.current) return;
      setData(result);
      setError("");
    } catch (err) {
      if (request === latest.current) setError(errorText(err));
    }
    if (request === latest.current) setLoading(false);
  }, [path]);

  useEffect(() => { void reload(); }, [reload]);
  return { data, setData, error, loading, reload };
}

/** The value once it has stopped changing, so that a search does not run on every key press. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return settled;
}

"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getToday = () => new Date().toISOString().slice(0, 10);

// Today as YYYY-MM-DD in UTC, or null while the page is prerendered.
export function useToday() {
  return useSyncExternalStore(subscribe, getToday, () => null);
}

"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

// Until hydration, a native form submission would put the draft in the URL.
// Keep the direct mailto link available even if the client bundle never loads.
export function ContactEnhancement({ children }: { children: ReactNode }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return hydrated ? children : null;
}

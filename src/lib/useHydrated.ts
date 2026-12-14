import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Reserve the controls' space in server HTML, but enable actions only when
// React can handle them. Hydration needs no ongoing subscription.
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

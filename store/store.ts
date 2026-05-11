// Minimal external store, React-bindable via useSyncExternalStore.
// Same shape as the original frontend's store: dispatch(event) runs the
// reducer; setState lets the UI directly set non-event state (e.g. runId,
// optimistic status changes).

import { useSyncExternalStore } from "react";
import { AgentEvent } from "@/lib/events";
import { AppState, initialState, reducer } from "./reducer";

type Listener = () => void;

class Store {
  private state: AppState = initialState;
  private listeners = new Set<Listener>();

  getState = (): AppState => this.state;

  dispatch = (event: AgentEvent<Record<string, unknown>>) => {
    const next = reducer(this.state, event);
    if (next === this.state) return;
    this.state = next;
    for (const l of this.listeners) l();
  };

  setState = (updater: (s: AppState) => AppState) => {
    this.state = updater(this.state);
    for (const l of this.listeners) l();
  };

  reset = () => {
    this.state = initialState;
    for (const l of this.listeners) l();
  };

  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
}

// Single module-level instance, shared by all components.
export const store = new Store();

// Convenience hook for components to subscribe with React semantics.
export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(initialState)
  );
}

"use client";

import { useSyncExternalStore } from "react";

export type Toast = { id: number; icon: string; title: string; text: string };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const EMPTY: Toast[] = [];

function emit() {
  listeners.forEach((fn) => fn());
}

export function pushToast(icon: string, title: string, text: string) {
  const id = nextId++;
  toasts = [...toasts, { id, icon, title, text }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 3500);
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => toasts,
    () => EMPTY,
  );
}

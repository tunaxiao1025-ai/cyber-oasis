import type { MutableStore } from "../types";

export function createStore<T extends { entity?: string; zoneId?: number; statKey?: string; tag?: string }>(
  initialRecords: T[] = [],
  identity: (record: T) => string
): MutableStore<T> {
  const records = new Map<string, T>(initialRecords.map((record) => [identity(record), record]));
  const listeners = new Set<(records: T[]) => void>();

  const emit = () => {
    const snapshot = Array.from(records.values());
    listeners.forEach((listener) => listener(snapshot));
  };

  return {
    getAll() {
      return Array.from(records.values());
    },
    upsert(record) {
      records.set(identity(record), record);
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(Array.from(records.values()));
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

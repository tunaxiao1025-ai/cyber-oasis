import type { EventStream, VisualizationEvent } from "../types";

export function createEventStream(initialEvents: VisualizationEvent[] = []): EventStream {
  const events = [...initialEvents];
  const listeners = new Set<(events: VisualizationEvent[]) => void>();

  const emit = () => {
    const snapshot = [...events].reverse();
    listeners.forEach((listener) => listener(snapshot));
  };

  return {
    getAll() {
      return [...events].reverse();
    },
    push(event) {
      events.push(event);
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      listener([...events].reverse());
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

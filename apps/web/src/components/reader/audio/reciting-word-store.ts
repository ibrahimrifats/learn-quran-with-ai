export interface RecitingWord {
  /** "2:255" */
  key: string;
  wordIndex: number;
}

export interface RecitingWordStore {
  set: (next: RecitingWord | null) => void;
  indexFor: (key: string) => number | null;
  subscribe: (listener: () => void) => () => void;
}

/**
 * A tiny external store (for useSyncExternalStore). It notifies only when
 * the word actually changes, though set() is called on every frame.
 */
export function createRecitingWordStore(): RecitingWordStore {
  let current: RecitingWord | null = null;
  const listeners = new Set<() => void>();

  return {
    set(next) {
      if (current?.key === next?.key && current?.wordIndex === next?.wordIndex) return;

      current = next;
      listeners.forEach((listener) => listener());
    },

    indexFor: (key) => (current?.key === key ? current.wordIndex : null),

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

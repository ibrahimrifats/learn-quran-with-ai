export type AyahAudioStatus = "idle" | "loading" | "playing" | "error";

export interface Playback {
  /** "2:255" of the ayah that is loading, playing or failed; null when idle. */
  activeKey: string | null;
  status: AyahAudioStatus;
}

export interface PlaybackStore {
  get: () => Playback;
  set: (next: Playback) => void;
  /** This ayah's status: "idle" unless it is the active one. */
  statusFor: (key: string) => AyahAudioStatus;
  subscribe: (listener: () => void) => () => void;
}

const IDLE: Playback = { activeKey: null, status: "idle" };

/**
 * Which ayah is playing, outside React state. Each play button reads only
 * its own status (a string), so starting or stopping one ayah re-renders
 * that ayah and the previous one, not every ayah of the surah.
 */
export function createPlaybackStore(): PlaybackStore {
  let current = IDLE;
  const listeners = new Set<() => void>();

  return {
    get: () => current,

    set(next) {
      if (next.activeKey === current.activeKey && next.status === current.status) return;
      current = next.activeKey === null ? IDLE : next;
      listeners.forEach((listener) => listener());
    },

    statusFor: (key) => (current.activeKey === key ? current.status : "idle"),

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

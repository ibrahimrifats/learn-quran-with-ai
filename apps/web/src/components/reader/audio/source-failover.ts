/**
 * Plays an ayah from the first of several sources (EveryAyah, then our own
 * server) and moves to the next one when a source fails.
 *
 * A source "fails" in two ways:
 *  - it errors: DNS down, 404, server error. The browser fires "error".
 *  - it hangs: the server accepts the connection but sends nothing. No event
 *    ever fires, so a deadline catches it. The deadline is only armed while
 *    a backup is left, so the last source may take as long as it needs.
 *
 * Kept free of React so it is unit-tested with a fake audio element.
 */

/** The slice of HTMLAudioElement this module uses (a fake one in tests). */
export interface FailoverAudio {
  src: string;
  readonly error: unknown;
  play(): Promise<void>;
  addEventListener(type: "error" | "playing", listener: () => void): void;
}

interface FailoverOptions {
  /** How long a source may take to start before the next one is tried. */
  startTimeoutMs: number;
  /** Every source failed. */
  onExhausted: () => void;
  /** The browser refused to play (autoplay policy); trying elsewhere won't help. */
  onBlocked: () => void;
}

export interface SourceFailover {
  play: (sources: string[]) => void;
  stop: () => void;
}

export function createSourceFailover(audio: FailoverAudio, options: FailoverOptions): SourceFailover {
  let sources: string[] = [];
  let index = 0;
  let deadline: ReturnType<typeof setTimeout> | undefined;

  const clearDeadline = () => {
    if (deadline !== undefined) clearTimeout(deadline);
    deadline = undefined;
  };

  const load = () => {
    clearDeadline();
    audio.src = sources[index];

    if (index < sources.length - 1) deadline = setTimeout(next, options.startTimeoutMs);

    const attempt = { sources, index };
    audio.play().catch((error: unknown) => {
      // Load failures are handled by the "error" event, and a switch to the
      // next source aborts this play() (AbortError). Only a refusal to play
      // at all, for the attempt still current, is reported here.
      const isCurrent = attempt.sources === sources && attempt.index === index;
      if (isCurrent && error instanceof Error && error.name === "NotAllowedError") {
        clearDeadline();
        options.onBlocked();
      }
    });
  };

  function next() {
    if (sources.length === 0) return;

    if (index >= sources.length - 1) {
      clearDeadline();
      sources = [];
      options.onExhausted();
      return;
    }

    index += 1;
    load();
  }

  audio.addEventListener("error", next);
  audio.addEventListener("playing", clearDeadline);

  return {
    play(list) {
      sources = list;
      index = 0;
      load();
    },
    stop() {
      clearDeadline();
      sources = [];
    },
  };
}

/** The part of the Cache API a pack needs; a Map-backed fake works in tests. */
export interface PackCache {
  match(url: string): Promise<Response | undefined>;
  put(url: string, response: Response): Promise<void>;
}

export interface PackProgress {
  done: number;
  failed: number;
  total: number;
}

export interface PackResult extends PackProgress {
  aborted: boolean;
}

interface RunPackOptions {
  /** Parallel downloads. Low on purpose: the reader keeps using the network meanwhile. */
  concurrency?: number;
  signal?: AbortSignal;
  onProgress?: (progress: PackProgress) => void;
  fetcher?: typeof fetch;
  /** Awaited before each download, e.g. to wait until the browser is idle. */
  beforeEach?: () => Promise<void>;
}

/**
 * Downloads every URL that is not already in `cache` and stores it.
 *
 * Idempotent and resumable: a URL already cached counts as done without a
 * request, so running a pack again after a closed tab, a lost connection or
 * an app update continues where it stopped instead of starting over.
 *
 * One failed URL never stops the rest; it is counted and retried next run.
 * Redirected responses are not stored: a browser refuses to use one for a
 * page navigation, so caching it would break that page offline.
 *
 * Time O(n) requests, at most `concurrency` in flight; memory O(concurrency)
 * because each response streams straight into the cache.
 */
export async function runPack(urls: string[], cache: PackCache, options: RunPackOptions = {}): Promise<PackResult> {
  const { concurrency = 2, signal, onProgress, fetcher = fetch, beforeEach } = options;
  const total = urls.length;
  let nextIndex = 0;
  let done = 0;
  let failed = 0;

  async function worker() {
    while (!signal?.aborted) {
      const index = nextIndex++;
      if (index >= total) return;
      const url = urls[index];

      try {
        if (!(await cache.match(url))) {
          await beforeEach?.();
          if (signal?.aborted) return;
          const response = await fetcher(url, { signal });
          if (!response.ok || response.redirected) throw new Error(`Not cacheable: ${response.status}`);
          await cache.put(url, response);
        }
        done += 1;
      } catch {
        if (signal?.aborted) return;
        failed += 1;
      }

      onProgress?.({ done, failed, total });
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, total) }, worker));
  return { done, failed, total, aborted: Boolean(signal?.aborted) };
}

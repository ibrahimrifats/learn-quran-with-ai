import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";

/**
 * Browser-side reads of the public Quran JSON (public/quran or the data CDN),
 * for data loaded only when a reader asks for it (word meanings, surah
 * introductions). One request per URL for the whole visit: reopening a
 * panel or coming back to a surah reuses the same promise. A failed request
 * is dropped so the next try can succeed (for example after coming back online).
 *
 * Resolves null for a missing file (404); rejects on network errors.
 */
const requests = new Map<string, Promise<unknown>>();

export function loadPublicJson<T>(relativePath: string): Promise<T | null> {
  const url = `${QURAN_DATA_PUBLIC_URL}/${relativePath}`;
  let request = requests.get(url) as Promise<T | null> | undefined;
  if (!request) {
    request = fetch(url).then((response) => {
      if (response.ok) return response.json() as Promise<T>;
      if (response.status === 404) return null;
      throw new Error(`${relativePath}: HTTP ${response.status}`);
    });
    request.catch(() => requests.delete(url));
    requests.set(url, request);
  }
  return request;
}

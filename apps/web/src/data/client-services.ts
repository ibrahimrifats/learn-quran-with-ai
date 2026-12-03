import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";

import { StaticRecitationTimingReader } from "./adapters/static-recitation-timings";
import type { RecitationTimingReader } from "./ports/recitation-ports";

/**
 * Browser-side composition root: the client twin of services.ts (which is
 * server-only). Data that is loaded only after a reader acts (pressing play)
 * is wired here, so components still depend on a port, never on fetch.
 */
export interface ClientServices {
  recitationTimings: RecitationTimingReader;
}

export const clientServices: ClientServices = {
  recitationTimings: new StaticRecitationTimingReader(QURAN_DATA_PUBLIC_URL),
};

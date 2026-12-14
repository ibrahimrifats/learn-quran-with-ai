import { isValidClarityProjectId } from "@/lib/analytics/clarity";
import { isValidMeasurementId } from "@/lib/analytics/google-analytics";

/**
 * Microsoft Clarity (heatmaps and session replays). The project id is
 * public: it is in every page's HTML. Described in the privacy policy
 * (en.json → privacy), which must change with any change here (INVARIANT 4).
 */
export const CLARITY_PROJECT_ID = "zo5lnbsx6c";

/** Production only (local sessions would pollute the data), and only with a well-formed id (it is written into a script). */
export const isClarityEnabled = process.env.NODE_ENV === "production" && isValidClarityProjectId(CLARITY_PROJECT_ID);

/**
 * Google Analytics 4 web stream "Quran AI" (www.learnquranwithai.org). Public
 * like Clarity's id, and covered by the same privacy policy rule above.
 */
export const GA_MEASUREMENT_ID = "G-NZ73908S9T";

/** Production only, and only with a well-formed id (it is written into a script). */
export const isGaEnabled = process.env.NODE_ENV === "production" && isValidMeasurementId(GA_MEASUREMENT_ID);

/**
 * Put on any element that shows personal data (name, email, photo, user
 * lists). Clarity replaces its content in recordings.
 */
export const CLARITY_MASK = { "data-clarity-mask": "true" } as const;

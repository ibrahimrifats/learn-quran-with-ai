import { notFound } from "next/navigation";

/**
 * Any URL that matches no real page lands here, so it renders the shared
 * not-found screen (with navbar) instead of Next's bare default 404.
 *
 * `instant = false`: this route exists only to 404, so there is no static
 * shell for Cache Components to validate.
 */
export const instant = false;

export default function UnknownPage() {
  notFound();
}

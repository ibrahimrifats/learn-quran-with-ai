import Link from "next/link";

import type { AdminUserPage } from "@/types/admin";

interface AdminUsersTableProps {
  page: AdminUserPage;
  pageSize: number;
  countryLabel: (code: string | null) => string;
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));

const GENDER_LABEL: Record<string, string> = { male: "Male", female: "Female", other: "Other" };

export function AdminUsersTable({ page, pageSize, countryLabel }: AdminUsersTableProps) {
  const linkClass = "rounded-full border border-line-2 px-4 py-2 text-sm no-underline hover:bg-surface-2";
  const disabledClass = "rounded-full border border-line px-4 py-2 text-sm text-muted opacity-50";

  return (
    <section className="rounded-2xl border border-line bg-surface p-5" aria-label="Users">
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">
        Users (newest first, {pageSize} per page)
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-start text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 pe-4 text-start font-medium">Name</th>
              <th className="py-2 pe-4 text-start font-medium">Email</th>
              <th className="py-2 pe-4 text-start font-medium">Gender</th>
              <th className="py-2 pe-4 text-start font-medium">Country</th>
              <th className="py-2 pe-4 text-start font-medium">First login</th>
              <th className="py-2 text-start font-medium">Last seen</th>
            </tr>
          </thead>
          <tbody>
            {page.users.map((user) => (
              <tr key={user.id} className="border-t border-line">
                <td className="py-2 pe-4">{user.name ?? "—"}</td>
                <td className="py-2 pe-4">{user.email ?? "—"}</td>
                <td className="py-2 pe-4">{(user.gender && GENDER_LABEL[user.gender]) ?? "Not provided"}</td>
                <td className="py-2 pe-4">{countryLabel(user.countryCode)}</td>
                <td className="py-2 pe-4 whitespace-nowrap">{formatDate(user.firstLoginAt)}</td>
                <td className="py-2 whitespace-nowrap">{formatDate(user.lastSeenAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {page.users.length === 0 && <p className="py-6 text-center text-muted">No users here.</p>}
      </div>

      <nav className="mt-4 flex items-center justify-between" aria-label="Pagination">
        {page.previousCursor ? (
          <Link className={linkClass} href={`/admin-dashboard?before=${encodeURIComponent(page.previousCursor)}`}>
            ← Newer
          </Link>
        ) : (
          <span className={disabledClass}>← Newer</span>
        )}
        {page.nextCursor ? (
          <Link className={linkClass} href={`/admin-dashboard?after=${encodeURIComponent(page.nextCursor)}`}>
            Older →
          </Link>
        ) : (
          <span className={disabledClass}>Older →</span>
        )}
      </nav>
    </section>
  );
}

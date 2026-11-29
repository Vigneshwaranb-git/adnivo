/** Pure admin-allowlist logic (no I/O) so it is easy to test. */
export type AdminContext = { userId: string; email: string };

export function parseAdminEmails(list: string | undefined): string[] {
  return (list ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Admin = verified email that is explicitly allow-listed. Empty list means nobody is an admin. */
export function isAdmin(user: { email: string; emailVerified: boolean } | null | undefined, list: string | undefined) {
  if (!user || !user.emailVerified) return false;
  return parseAdminEmails(list).includes(user.email.trim().toLowerCase());
}

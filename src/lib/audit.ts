// Audit log (migration 0011): labels and time format shared by the settings
// and admin screens. Rows hold an action and a time, never document content.

const LABELS: Record<string, string> = {
  account_suspended: "החשבון הושהה",
  account_restored: "החשבון הופעל מחדש",
  account_deleted: "חשבון נמחק",
  vault_passphrase_changed: "סיסמת הכספת הוחלפה",
  document_deleted: "מסמך נמחק",
};

export const auditLabel = (action: string) => LABELS[action] ?? "פעולה אחרת";

// The server does not run in Israel, so the time zone is set explicitly.
const timeFormat = new Intl.DateTimeFormat("he-IL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jerusalem",
});

export const auditTime = (iso: string) => timeFormat.format(new Date(iso));

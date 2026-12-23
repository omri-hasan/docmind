import { auditLabel, auditTime } from "@/lib/audit";

export type AuditRow = {
  id: number;
  action: string;
  created_at: string;
  actor_name: string | null;
  account_name: string | null;
};

// Suspensions and account deletions. Users' own document and vault actions
// are never returned to admins (see admin_audit_log in migration 0011).
export function AuditLog({ rows, errorCode }: { rows: AuditRow[]; errorCode?: string }) {
  return (
    <section aria-labelledby="audit-title">
      <h2 id="audit-title" className="mb-1 text-lg font-semibold">
        יומן פעולות
      </h2>
      <p className="mb-3 text-sm text-muted">50 ההשהיות, ההפעלות מחדש והמחיקות האחרונות של חשבונות.</p>

      {errorCode ? (
        <p role="alert" className="rounded-2xl border border-border bg-card p-4 text-sm">
          {errorCode === "PGRST202"
            ? "היומן עוד לא הופעל. הרץ את קובץ ה-SQL 0011_audit_log.sql ב-Supabase."
            : "לא הצלחנו לטעון את היומן. רענן את הדף ונסה שוב."}
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-4 text-sm">עוד אין פעולות ביומן.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[520px] text-sm">
            <caption className="sr-only">יומן פעולות, החדשות קודם</caption>
            <thead className="border-b border-border text-muted">
              <tr>
                <th scope="col" className="p-3 text-start font-medium">מתי</th>
                <th scope="col" className="p-3 text-start font-medium">פעולה</th>
                <th scope="col" className="p-3 text-start font-medium">חשבון</th>
                <th scope="col" className="p-3 text-start font-medium">בוצע על ידי</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const deleted = row.action === "account_deleted";
                return (
                  <tr key={row.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <time dateTime={row.created_at}>{auditTime(row.created_at)}</time>
                    </td>
                    <td className="p-3 font-medium">{auditLabel(row.action)}</td>
                    <td className="p-3">{deleted ? "לא נשמר" : <bdi>{row.account_name}</bdi>}</td>
                    <td className="p-3">
                      {deleted ? "לא נשמר" : row.actor_name ? <bdi>{row.actor_name}</bdi> : "לא ידוע"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

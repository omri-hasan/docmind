import { auditLabel, auditTime } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActivityRow = { id: number; action: string; created_at: string };

// The user's own sensitive actions. Row Level Security limits the query to
// their rows; the filter below only makes that explicit.
export async function AccountActivity() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("id,action,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<ActivityRow[]>();

  if (error) {
    // Migration 0011 has not been run yet: show nothing.
    if (error.code === "PGRST205" || error.code === "42P01") return null;
    console.error("settings: activity failed", error.code);
  }

  return <ActivityCard rows={data ?? []} failed={Boolean(error)} />;
}

export function ActivityCard({ rows, failed }: { rows: ActivityRow[]; failed: boolean }) {
  return (
    <section aria-labelledby="activity-title" className="rounded-2xl border border-border bg-card p-6">
      <h2 id="activity-title" className="font-semibold">
        פעילות בחשבון
      </h2>
      <p className="mt-1 text-sm text-muted">
        20 הפעולות הרגישות האחרונות. אם מופיעה כאן החלפת סיסמת כספת או מחיקה שלא עשית, החלף מיד את סיסמת הכניסה ואת
        סיסמת הכספת.
      </p>
      {failed ? (
        <p role="alert" className="mt-4 text-sm text-red-800">
          לא הצלחנו לטעון את הפעילות. רענן את הדף ונסה שוב.
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm">עוד אין פעולות להצגה.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border text-sm">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
              <span className="font-medium">{auditLabel(row.action)}</span>
              <time dateTime={row.created_at} className="text-muted">
                {auditTime(row.created_at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

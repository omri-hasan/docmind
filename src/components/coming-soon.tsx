import type { LucideIcon } from "lucide-react";

// Placeholder for screens that arrive in a later milestone.
export function ComingSoon({
  title,
  description,
  milestone,
  icon: Icon,
}: {
  title: string;
  description: string;
  milestone: string;
  icon: LucideIcon;
}) {
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <Icon size={40} className="text-primary" aria-hidden="true" />
        <p className="mt-4 text-muted">{description}</p>
        <span className="mt-4 rounded-full bg-background px-3 py-1 text-xs text-muted">
          יגיע באבן דרך {milestone}
        </span>
      </div>
    </section>
  );
}

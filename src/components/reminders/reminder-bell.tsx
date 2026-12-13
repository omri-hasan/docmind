"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { countDue, REMINDERS_CHANGED } from "@/lib/reminders/client";

// Header bell. Counts due reminders without the vault key (only the dates are
// readable), so it works even while the vault is locked. The details show on
// the reminders page, after unlocking.
export function ReminderBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    const refresh = () => countDue().then((n) => alive && setCount(n));
    refresh();
    window.addEventListener(REMINDERS_CHANGED, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener(REMINDERS_CHANGED, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const label = count === 0 ? "תזכורות, אין תזכורות חדשות" : count === 1 ? "תזכורות, תזכורת אחת דורשת תשומת לב" : `תזכורות, ${count} תזכורות דורשות תשומת לב`;

  return (
    <Link
      href="/reminders"
      aria-label={label}
      className="relative inline-flex size-11 items-center justify-center rounded-xl text-muted hover:bg-background hover:text-foreground"
    >
      <Bell size={20} aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute end-1 top-1 flex min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-xs font-bold text-white"
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

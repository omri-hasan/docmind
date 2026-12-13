"use client";

import { useSearchParams } from "next/navigation";

/** Shown after "delete my account" sends the user here. */
export function DeletedNotice() {
  const params = useSearchParams();
  if (params.get("deleted") !== "1") return null;
  return (
    <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
      החשבון וכל המידע שלך נמחקו.
    </p>
  );
}

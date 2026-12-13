"use client";

import { OFFSET_CHOICES, offsetLabel } from "@/lib/reminders/logic";

/** Checkboxes for "when to remind", as a labelled group. */
export function OffsetPicker({
  value,
  onChange,
  legend = "מתי להזכיר לך",
}: {
  value: number[];
  onChange: (next: number[]) => void;
  legend?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {OFFSET_CHOICES.map((days) => (
          <label key={days} className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={value.includes(days)}
              onChange={(e) =>
                onChange(e.target.checked ? [...value, days] : value.filter((d) => d !== days))
              }
              className="size-5 accent-primary"
            />
            {offsetLabel(days)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

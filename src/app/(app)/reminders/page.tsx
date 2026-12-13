import type { Metadata } from "next";
import { RemindersList } from "./reminders-list";

export const metadata: Metadata = { title: "תזכורות · DocMind" };

export default function RemindersPage() {
  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="mb-2 text-2xl font-bold">תזכורות</h1>
      <RemindersList />
    </section>
  );
}

import type { Metadata } from "next";
import { AskAll } from "./ask-all";

export const metadata: Metadata = { title: "שאל את DocMind · DocMind" };

export default function AskPage() {
  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="mb-2 text-2xl font-bold">שאל את DocMind</h1>
      <AskAll />
    </section>
  );
}

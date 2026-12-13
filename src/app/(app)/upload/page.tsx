import type { Metadata } from "next";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "העלאה · DocMind" };

export default function UploadPage() {
  return (
    <section className="mx-auto max-w-xl">
      <h1 className="mb-6 text-2xl font-bold">העלאת מסמך</h1>
      <UploadForm />
    </section>
  );
}

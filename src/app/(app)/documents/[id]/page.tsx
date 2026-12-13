import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentView } from "./document-view";

export const metadata: Metadata = { title: "מסמך · DocMind" };

export default function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  return (
    <Suspense
      fallback={
        <p role="status" className="py-10 text-center text-muted">
          טוען…
        </p>
      }
    >
      <DocumentLoader params={params} />
    </Suspense>
  );
}

async function DocumentLoader({ params }: { params: PageProps<"/documents/[id]">["params"] }) {
  const { id } = await params;
  return <DocumentView id={id} />;
}

import type { Metadata } from "next";
import { FolderOpen } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "המסמכים שלי · DocMind" };

export default function LibraryPage() {
  return (
    <ComingSoon
      title="המסמכים שלי"
      description="כאן יופיעו כל המסמכים שלך, עם חיפוש וסינון לפי קטגוריה, תגית ותאריך."
      milestone="5"
      icon={FolderOpen}
    />
  );
}

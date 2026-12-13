import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "העלאה · DocMind" };

export default function UploadPage() {
  return (
    <ComingSoon
      title="העלאת מסמך"
      description="כאן תוכל להעלות PDF או לצלם מסמך, והוא יוצפן לפני שהוא יוצא מהמכשיר."
      milestone="2"
      icon={Upload}
    />
  );
}

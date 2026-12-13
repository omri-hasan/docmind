import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "שאל את DocMind · DocMind" };

export default function AskPage() {
  return (
    <ComingSoon
      title="שאל את DocMind"
      description='שאל שאלות על כל המסמכים שלך, למשל "מתי נגמר החוזה?", וקבל תשובה עם הפניה למסמך.'
      milestone="7"
      icon={MessageCircle}
    />
  );
}

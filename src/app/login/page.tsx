import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "התחברות · DocMind" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <Link href="/" className="text-2xl font-bold">
        DocMind
      </Link>
      <AuthForm />
    </main>
  );
}

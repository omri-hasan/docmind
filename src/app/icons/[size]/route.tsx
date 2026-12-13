import { appIcon } from "@/lib/app-icon";

// /icons/192, /icons/512 (rounded, for the manifest) and
// /icons/maskable-512 (full bleed, for Android adaptive icons).
const SIZES: Record<string, { size: number; maskable: boolean }> = {
  "192": { size: 192, maskable: false },
  "512": { size: 512, maskable: false },
  "maskable-512": { size: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const spec = SIZES[(await params).size];
  if (!spec) return new Response("Not found", { status: 404 });
  return appIcon(spec.size, spec.maskable ? { padding: 0.24, rounded: false } : {});
}

"use client";

import { useId, useState } from "react";
import { Mail, MessageCircle, Share2 } from "lucide-react";

// Sends the decrypted file to another app (WhatsApp, email, ...).
// On phones this opens the system share sheet with the file attached. Where
// the browser cannot share files (most desktops), the file is downloaded and
// the user gets WhatsApp and email links to attach it there.
// The file leaves the vault on purpose, at the user's request: the shared copy
// is not encrypted, and the hint under the button says so.

const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-500 bg-card px-4 font-medium hover:bg-stone-50";

export function ShareButton({ blob, fileName, title }: { blob: Blob; fileName: string; title: string }) {
  const hintId = useId();
  const [fallback, setFallback] = useState(false);
  const [status, setStatus] = useState("");

  async function share() {
    setStatus("");
    const file = new File([blob], fileName, { type: blob.type });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        setStatus("המסמך נשלח לשיתוף.");
      } catch (err) {
        // The user closed the share sheet: nothing to report.
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("השיתוף לא הצליח. אפשר להוריד את הקובץ ולצרף אותו ידנית.");
      }
      return;
    }
    // No file sharing here: download it so it can be attached.
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    setFallback(true);
    setStatus(`הקובץ ${fileName} נשמר בתיקיית ההורדות. פתח וואטסאפ או מייל וצרף אותו.`);
  }

  const text = `מצרף את המסמך: ${title}`;
  return (
    <div className="basis-full space-y-2 sm:basis-auto">
      <button type="button" onClick={share} aria-describedby={hintId} className={buttonClass}>
        <Share2 size={18} aria-hidden="true" />
        שיתוף
      </button>
      <p id={hintId} className="text-xs text-muted">
        לוואטסאפ, למייל או לאפליקציה אחרת. העותק שנשלח לא מוצפן.
      </p>
      {fallback && (
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass}
          >
            <MessageCircle size={18} aria-hidden="true" />
            וואטסאפ
            <span className="sr-only">(נפתח בחלון חדש)</span>
          </a>
          <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`} className={buttonClass}>
            <Mail size={18} aria-hidden="true" />
            מייל
          </a>
        </div>
      )}
      <p role="status" className="text-sm text-muted empty:hidden">
        {status}
      </p>
    </div>
  );
}

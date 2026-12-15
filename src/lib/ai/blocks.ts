/**
 * Splits text into small citable blocks (about one paragraph). A citation quotes
 * whole blocks, so small blocks keep the quote on the passage that answers the
 * question instead of starting at the top of the document.
 */
export function citableBlocks(text: string, size = 320): string[] {
  const pieces: string[] = [];
  for (const para of text.split(/\n/)) {
    const p = para.trim();
    if (!p) continue;
    if (p.length <= size) {
      pieces.push(p);
      continue;
    }
    // A long paragraph is split at sentence ends.
    pieces.push(...(p.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [p]).map((s) => s.trim()));
  }
  const out: string[] = [];
  let current = "";
  for (const p of pieces.filter(Boolean)) {
    if (current && current.length + p.length + 1 > size) {
      out.push(current);
      current = "";
    }
    current = current ? `${current}\n${p}` : p;
  }
  if (current) out.push(current);
  return out;
}

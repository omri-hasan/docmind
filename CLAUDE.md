@AGENTS.md

# DocMind: project rules

Hebrew-only personal document organizer. Next.js 16 (App Router, Cache Components on),
TypeScript, Tailwind 4, Supabase (Auth, Postgres, Storage), Claude API.
Talk to the project owner in Hebrew. Build one milestone at a time and end each with a
short Hebrew test checklist.

## Privacy (hard requirement)

The database owner must not be able to read any user's documents. Document files, text,
fields, summaries, category/tag names and chat are encrypted in the browser before they
are stored (the "vault"). Never store or log document content in plaintext on the server.
Every table has `user_id` and Row Level Security. Every Server Action and Route Handler
verifies the user itself; the proxy redirect is not an authorization check.

How to encrypt (milestone 1.5 onward):
- Signed-in pages render inside `<VaultGate>` (in `src/app/(app)/layout.tsx`), so client
  components there can call `useVault()` to get `{ key, userId }`.
- Encrypt with `encryptText` / `encryptBytes` from `src/lib/vault/crypto.ts` and pass a
  `context` that names the record and field, e.g. `document:<id>:summary`, so ciphertexts
  cannot be swapped between rows. Decrypt with the same context.
- The vault key never leaves the browser and is never sent to the server. Data that must
  reach the AI is decrypted in the browser and sent for that one request only.
- `npm test` runs the crypto tests; keep them passing when touching the vault.
- Every AI route starts with `guardAiRequest(kind)` from `src/lib/ai/guard.ts` (user check,
  AI configured, per-user usage limit). Logs carry error types and codes only, never content.
- `supabase/checks/rls_check.sql` lists RLS/grant problems; run it after adding a table.

## Accessibility: Israeli Standard 5568 (WCAG 2.0 AA), required

Every screen and component must meet these before a milestone is done:

- **Language and direction:** `lang="he" dir="rtl"` on `<html>`. Mark LTR runs (emails,
  numbers, code, English names) with `dir="ltr"`. Use logical classes (`ms-`, `me-`,
  `ps-`, `pe-`, `start-`, `end-`, `border-s/e`), never `ml-`/`mr-`/`left-`/`right-`.
- **Structure:** one `<h1>` per page (may be `sr-only`), headings in order, landmarks
  (`header`, `nav` with `aria-label`, `main id="main"`, `footer`). The skip link in the root
  layout targets `#main`, so every page's `<main>` must have `id="main"`.
- **Keyboard:** everything works with Tab/Enter/Space/Esc, focus order follows the visual
  order, focus is always visible (global `:focus-visible` style, do not remove it), no
  keyboard traps. Dialogs move focus in and return it on close. Use real `<button>` and
  `<a>`, never clickable `<div>`s.
- **Forms:** use `Field`, `FormMessage`, `SubmitButton` from `src/components/form.tsx`.
  Every input has a visible `<label>`; hints via `aria-describedby`; errors in
  `role="alert"` and written in plain Hebrew saying how to fix them; mark optional fields.
- **Color and contrast:** text ≥ 4.5:1 (large text ≥ 3:1), control borders and icons that
  carry meaning ≥ 3:1. Use the theme colors in `globals.css` (`text-muted` is safe on
  white and slate-100). Never use color alone to convey meaning (add text or an icon).
- **Images and icons:** meaningful images get Hebrew `alt`; decorative icons get
  `aria-hidden="true"`. Icon-only buttons need an `aria-label` in Hebrew.
- **Dynamic content:** loading states have `sr-only` "טוען…" text; status updates
  (upload progress, AI processing done) use `role="status"`/`aria-live="polite"`.
- **Motion and zoom:** respect `prefers-reduced-motion` (global rule in `globals.css`),
  never block zoom in the viewport, layout works at 200% zoom and at 320px width.
- **Touch targets:** at least 44×44px on mobile.
- **Accessibility statement:** `/accessibility` must stay linked from every page and be
  updated (`src/lib/site.ts`) when features change.
- **Verify:** test each new screen with keyboard only and run an axe scan in the browser
  before calling a milestone done.

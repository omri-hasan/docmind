# DocMind

מארגן מסמכים אישיים בעברית: העלאה, סיווג וחילוץ פרטים עם AI, חיפוש ושאלות בשפה חופשית.
המסמכים מוצפנים בדפדפן של המשתמש, כך שגם מנהל המערכת לא יכול לקרוא אותם.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Auth, Postgres, Storage) · Claude API

## הרצה מקומית

```powershell
npm install
copy .env.example .env.local   # ואז למלא את הערכים
npm run dev
```

האפליקציה עולה בכתובת http://localhost:3000.

## משתני סביבה

| משתנה | איפה מוצאים | הערה |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API | |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys | `sb_publishable_...` או המפתח הישן `anon` |
| `ANTHROPIC_API_KEY` | console.anthropic.com | נדרש מאבן דרך 3, צד שרת בלבד |

## פריסה ל-Vercel

1. מעלים את הריפו ל-GitHub.
2. ב-Vercel: Add New → Project → בוחרים את הריפו.
3. תחת Environment Variables מוסיפים את המשתנים מהטבלה.
4. Deploy.

## מבנה

```
src/
  app/              דפים ו-layout (RTL, גופן Heebo)
  lib/supabase/     לקוחות Supabase לדפדפן, לשרת ול-proxy
  proxy.ts          רענון סשן ההתחברות בכל בקשה
```

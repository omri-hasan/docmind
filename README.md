# DocMind

מארגן מסמכים אישיים בעברית: מעלים חוזה, פוליסה, קבלה או תלוש, ו-DocMind קורא, מסווג, מחלץ את הפרטים החשובים, עונה על שאלות עם מקור ומזכיר לפני שמשהו פג תוקף.
**המסמכים מוצפנים בדפדפן של המשתמש, ולכן גם מנהל המערכת לא יכול לקרוא אותם.**

- **אתר חי:** https://docmind-sooty.vercel.app
- **נבנה במסגרת:** הקורס "Vibe Coding לעולם העסקי", הקריה האקדמית אונו

## מה אפשר לעשות

- להעלות PDF או צילום (עד 20 מ״ב), ולקבל כותרת, קטגוריה, סיכום ופרטים חשובים.
- לבדוק ולתקן את מה שה-AI חילץ לפני השמירה.
- לחפש בכל המסמכים, ולשאול שאלות על מסמך אחד או על כולם. כל תשובה מגיעה עם ציטוט מהמסמך.
- לקבל תזכורות לפני תאריכי תפוגה ומועדים.
- לשתף מסמך לוואטסאפ או למייל.
- נגישות לפי התקן הישראלי 5568, כולל תפריט נגישות בכל עמוד.

## טכנולוגיות

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Auth, Postgres עם RLS, Storage) · Claude API · Web Crypto (AES-GCM) · Vercel

## מסמכים

| מסמך | תוכן |
|---|---|
| [docs/requirements.md](docs/requirements.md) | דרישות פונקציונליות ולא פונקציונליות |
| [docs/architecture.md](docs/architecture.md) | תרשימי ארכיטקטורה, הצפנה והחלטות |
| [docs/spec/spec-draft.md](docs/spec/spec-draft.md) | מסמך האפיון |
| [docs/research/interview-1.md](docs/research/interview-1.md) | ראיון ובדיקת משתמש |

## הרצה מקומית

```powershell
npm install
copy .env.example .env.local   # ואז למלא את הערכים
npm run dev
```

האפליקציה עולה בכתובת http://localhost:3000.

בדיקות: `npm test` (כולל בדיקות ההצפנה), `npm run lint`, `npm run build`.

## משתני סביבה

| משתנה | איפה מוצאים | הערה |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase ← Project Settings ← Data API | |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase ← Project Settings ← API Keys | `sb_publishable_...`. מותר בדפדפן |
| `ANTHROPIC_API_KEY` | console.anthropic.com | צד שרת בלבד. אף פעם לא `NEXT_PUBLIC_` |

אין להשתמש במפתח `service_role` או `sb_secret_` באפליקציה. `.env.local` לא עולה לגיטהאב.

## מסד הנתונים

את קובצי ה-SQL ב-`supabase/migrations` מריצים לפי הסדר ב-Supabase ← SQL Editor. אחרי הוספת טבלה מריצים את `supabase/checks/rls_check.sql`, כדי לוודא שלכל טבלה יש RLS.

## פריסה ל-Vercel

1. מחברים את הריפו מגיטהאב: Add New ← Project.
2. תחת Environment Variables מוסיפים את שלושת המשתנים.
3. Deploy. מכאן כל דחיפה ל-`main` מתפרסת אוטומטית.

## מבנה

```
src/
  app/              דפים ו-API (analyze, chat)
  components/       רכיבי ממשק, כספת, תפריט נגישות
  lib/vault/        הצפנה ופענוח בדפדפן
  lib/ai/           ניתוח ושאלות מול Claude, מכסות שימוש
  lib/supabase/     לקוחות Supabase לדפדפן, לשרת ול-proxy
supabase/migrations טבלאות ו-RLS
docs/               דרישות, ארכיטקטורה, אפיון ומחקר
```

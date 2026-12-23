import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = { title: "פרטיות ואבטחה · DocMind" };

export default function PrivacyPage() {
  return (
    <>
      <header className="flex h-14 items-center px-4 sm:px-8">
        <Link href="/">
          <Logo />
        </Link>
      </header>

      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <article className="space-y-8 rounded-2xl border border-border bg-card p-6 leading-relaxed sm:p-10">
          <h1 className="text-3xl font-bold">פרטיות ואבטחה</h1>

          <Section title="העיקרון: הכספת שלך">
            <p>
              המסמכים שלך מוצפנים במכשיר שלך לפני שהם נשלחים לשרת, במפתח שנפתח רק עם סיסמת הכספת או
              מפתח השחזור שלך. המפתח לא נשלח לשרת אף פעם. לכן גם מי שמנהל את מסד הנתונים לא יכול לקרוא
              את המסמכים שלך.
            </p>
          </Section>

          <Section title="מה מוצפן">
            <ul className="list-disc space-y-1 ps-6">
              <li>הקבצים עצמם, שמם, סוגם וגודלם.</li>
              <li>הטקסט שנקרא מהמסמך, הסיכום והפרטים שחולצו.</li>
              <li>שמות הקטגוריות והתגיות, והשיוך שלהן למסמכים.</li>
              <li>השאלות והתשובות בשיחות.</li>
              <li>על מה כל תזכורת ולאיזה תאריך היא מתייחסת.</li>
            </ul>
          </Section>

          <Section title="מה נשמר גלוי, ולמה">
            <ul className="list-disc space-y-1 ps-6">
              <li>כתובת האימייל והשם שלך, לצורך התחברות.</li>
              <li>מתי כל מסמך הועלה, גודל הקובץ המוצפן ומצב העיבוד שלו.</li>
              <li>
                הימים שבהם צריך להזכיר לך משהו, ואם סימנת את התזכורת כטופלה. כך אפשר להציג את מספר
                התזכורות גם כשהכספת נעולה.
              </li>
              <li>מתי שלחת בקשה ל-AI (בלי תוכן), כדי להגביל שימוש חריג.</li>
            </ul>
          </Section>

          <Section title="איפה המידע נשמר">
            <p>
              המידע נשמר מחוץ לישראל, בשרתים של חברת <span dir="ltr">Supabase</span> במומבאי שבהודו. המסמכים
              וכל מה שמופיע ברשימה ״מה מוצפן״ נשמרים שם מוצפנים, והמפתח לא נמצא שם. הפרטים שברשימה ״מה נשמר
              גלוי״ נשמרים שם בלי ההצפנה של הכספת.
            </p>
          </Section>

          <Section title="מה רואה מנהל המערכת">
            <p>
              למנהל המערכת יש מסך ניהול שמציג רק מספרים ופרטי חשבון: כמה משתמשים וכמה מסמכים יש, נפח האחסון
              המוצפן, כמה פעמים השתמשו ב-AI, ולכל משתמש את השם, האימייל ותאריכי ההצטרפות והכניסה. המנהל יכול
              להשהות חשבון במקרה של שימוש לרעה. הוא לא יכול לראות את המסמכים, את שמותיהם, את הסיכומים, את
              הקטגוריות או את השיחות, כי הם מוצפנים במפתח שרק לך יש.
            </p>
          </Section>

          <Section title="קריאה עם AI">
            <p>
              כדי ש-Claude יקרא מסמך או יענה על שאלה, הדפדפן שלך מפענח את מה שנדרש ושולח אותו דרך השרת
              שלנו אל Anthropic, לבקשה אחת. השרת שלנו לא שומר את התוכן ולא כותב אותו ללוגים. התשובה
              חוזרת לדפדפן ומוצפנת שם לפני השמירה. Anthropic מעבדת את הבקשה לפי תנאי השימוש שלה ב-API.
            </p>
            <p className="mt-2">
              חשוב להבין: ההבטחה היא שאין גישה למידע <strong>השמור</strong>. בזמן בקשה ל-AI, התוכן עובר
              דרך השרת בזיכרון בלבד.
            </p>
          </Section>

          <Section title="השליטה שלך">
            <ul className="list-disc space-y-1 ps-6">
              <li>הכספת ננעלת אחרי 15 דקות בלי פעילות, ובכל רענון או סגירה של הדף.</li>
              <li>אפשר לשנות את סיסמת הכספת בהגדרות.</li>
              <li>
                כשאתה מוריד מסמך או משתף אותו לוואטסאפ, למייל או לאפליקציה אחרת, נשלח עותק לא מוצפן. מאותו
                רגע העותק הזה כפוף לכללים של האפליקציה שבחרת.
              </li>
              <li>
                ב<strong>הגדרות ← מחיקת החשבון וכל המידע</strong> אפשר למחוק לצמיתות את כל הקבצים, המידע
                והחשבון.
              </li>
              <li>
                אם תאבד גם את סיסמת הכספת וגם את מפתח השחזור, אי אפשר לשחזר את המסמכים. אף אחד, גם לא
                אנחנו, יכול לפתוח אותם.
              </li>
            </ul>
          </Section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

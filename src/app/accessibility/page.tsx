import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { ACCESSIBILITY_CONTACT, ACCESSIBILITY_STATEMENT_UPDATED } from "@/lib/site";

export const metadata: Metadata = { title: "הצהרת נגישות · DocMind" };

export default function AccessibilityPage() {
  return (
    <>
      <header className="flex h-14 items-center px-4 sm:px-8">
        <Link href="/">
          <Logo />
        </Link>
      </header>

      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <article className="space-y-8 rounded-2xl border border-border bg-card p-6 leading-relaxed sm:p-10">
          <h1 className="text-3xl font-bold">הצהרת נגישות</h1>

          <Section title="מחויבות לנגישות">
            <p>
              DocMind רואה חשיבות רבה במתן שירות שוויוני לכל המשתמשים, ובכלל זה אנשים עם
              מוגבלויות. אנו פועלים כדי שהאתר יהיה נגיש, נוח וקל לשימוש לכולם.
            </p>
          </Section>

          <Section title="רמת הנגישות">
            <p>
              האתר פותח בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות),
              התשע&quot;ג-2013, ולתקן הישראלי <strong>ת&quot;י 5568</strong>, המבוסס על הנחיות{" "}
              <span dir="ltr">WCAG 2.0</span>, ברמה <strong>AA</strong>.
            </p>
          </Section>

          <Section title="התאמות שבוצעו באתר">
            <ul className="list-disc space-y-1 ps-6">
              <li>
                תפריט נגישות בכל עמוד (הכפתור העגול בפינת המסך): הגדלת טקסט, ניגודיות גבוהה, הדגשת
                קישורים, גופן קריא ועצירת אנימציות. הבחירה נשמרת בדפדפן.
              </li>
              <li>האתר כולו בעברית, בכיוון ימין לשמאל, עם הגדרת שפה תקינה לקוראי מסך.</li>
              <li>ניווט מלא באמצעות המקלדת, עם סימון בולט של הרכיב שבפוקוס.</li>
              <li>קישור &quot;דילוג לתוכן הראשי&quot; בתחילת כל עמוד.</li>
              <li>מבנה כותרות ואזורי ניווט מסודרים, לשימוש נוח בקוראי מסך.</li>
              <li>לכל שדה בטופס יש תווית, והודעות שגיאה ואישור מוקראות אוטומטית.</li>
              <li>ניגודיות צבעים העומדת בדרישות רמה AA.</li>
              <li>אפשרות הגדלת טקסט עד 200% בלי פגיעה בתוכן, ותצוגה מותאמת למסכים קטנים.</li>
              <li>כיבוי אנימציות למשתמשים שהגדירו &quot;הפחתת תנועה&quot; במערכת ההפעלה.</li>
              <li>אייקונים דקורטיביים מוסתרים מקוראי מסך, ולכל כפתור יש שם ברור.</li>
              <li>
                בשיחה עם DocMind, תשובות חדשות מוקראות אוטומטית, וכל הפניה למקור היא קישור עם שם
                שמתאר אותה.
              </li>
              <li>מספר התזכורות בפעמון מוקרא כטקסט מלא, ולא רק כמספר צבעוני.</li>
              <li>מצב העיבוד, רמת הביטחון בפרטים שחולצו ומצב התזכורות מוצגים גם בטקסט או באייקון, ולא בצבע בלבד.</li>
              <li>אזורי לחיצה בגודל של 44 על 44 פיקסלים לפחות בטלפון.</li>
            </ul>
          </Section>

          <Section title="דפדפנים וטכנולוגיות מסייעות">
            <p>
              האתר נבדק בגרסאות העדכניות של Chrome, Edge, Firefox ו-Safari, ומותאם לשימוש עם
              קוראי מסך נפוצים כמו NVDA ו-VoiceOver.
            </p>
          </Section>

          <Section title="מגבלות ידועות">
            <ul className="list-disc space-y-1 ps-6">
              <li>
                מסמכים שהמשתמשים מעלים (למשל קובצי PDF סרוקים) מוצגים כפי שהם, ואין לנו שליטה
                על הנגישות שלהם. הסיכום והפרטים שהמערכת מחלצת מהם מוצגים כטקסט נגיש.
              </li>
              <li>
                הסיכומים, הפרטים והתשובות נכתבים על ידי בינה מלאכותית, ועלולים לכלול טעויות. לכן כל
                תשובה מגיעה עם ציטוט מהמסמך שאפשר לבדוק.
              </li>
              <li>האתר בפיתוח פעיל, וייתכן שחלקים חדשים עדיין לא נבדקו במלואם.</li>
            </ul>
          </Section>

          <Section title="נתקלתם בבעיה? דברו איתנו">
            <p>
              אם נתקלתם ברכיב שאינו נגיש או בקושי בשימוש באתר, נשמח לשמוע ולתקן. נא לציין את
              העמוד, את תיאור הבעיה, ואת הדפדפן והטכנולוגיה המסייעת שבהם השתמשתם.
            </p>
            {ACCESSIBILITY_CONTACT ? (
              <dl className="mt-4 space-y-1">
                <div>
                  <dt className="inline font-semibold">רכז/ת נגישות: </dt>
                  <dd className="inline">{ACCESSIBILITY_CONTACT.name}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">אימייל: </dt>
                  <dd className="inline">
                    <a
                      href={`mailto:${ACCESSIBILITY_CONTACT.email}`}
                      dir="ltr"
                      className="text-primary underline underline-offset-2"
                    >
                      {ACCESSIBILITY_CONTACT.email}
                    </a>
                  </dd>
                </div>
                {ACCESSIBILITY_CONTACT.phone && (
                  <div>
                    <dt className="inline font-semibold">טלפון: </dt>
                    <dd className="inline" dir="ltr">
                      {ACCESSIBILITY_CONTACT.phone}
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-4 text-muted">פרטי הקשר של רכז/ת הנגישות יפורסמו כאן בקרוב.</p>
            )}
          </Section>

          <p className="border-t border-border pt-6 text-sm text-muted">
            ההצהרה עודכנה בתאריך {ACCESSIBILITY_STATEMENT_UPDATED}.
          </p>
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

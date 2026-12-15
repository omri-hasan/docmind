// Maps Supabase Auth error codes to Hebrew messages shown to the user.
const MESSAGES: Record<string, string> = {
  invalid_credentials: "האימייל או הסיסמה שגויים.",
  email_not_confirmed: "צריך לאשר את כתובת האימייל. בדוק את תיבת הדואר שלך.",
  user_already_exists: "כבר קיים חשבון עם האימייל הזה. נסה להתחבר.",
  email_exists: "כבר קיים חשבון עם האימייל הזה. נסה להתחבר.",
  weak_password: "הסיסמה חלשה מדי. בחר סיסמה של 8 תווים לפחות.",
  over_email_send_rate_limit: "נשלחו יותר מדי מיילים. נסה שוב בעוד כמה דקות.",
  over_request_rate_limit: "יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.",
  signup_disabled: "ההרשמה סגורה כרגע.",
  email_address_invalid: "כתובת האימייל לא תקינה. בדוק שהיא כתובה נכון, למשל name@gmail.com.",
  validation_failed: "אחד הפרטים לא תקין. בדוק את כתובת האימייל ואת הסיסמה.",
  email_provider_disabled:
    "כניסה עם אימייל וסיסמה לא זמינה כרגע. אפשר להמשיך עם Google, או לנסות שוב מאוחר יותר.",
  over_sms_send_rate_limit: "יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.",
};

export const GENERIC_AUTH_ERROR =
  "לא הצלחנו להשלים את הפעולה בגלל תקלה אצלנו. נסה שוב בעוד רגע, או המשך עם Google.";

export function authErrorMessage(code: string | undefined): string {
  return (code && MESSAGES[code]) || GENERIC_AUTH_ERROR;
}

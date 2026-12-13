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
  email_address_invalid: "כתובת האימייל לא תקינה.",
};

export const GENERIC_AUTH_ERROR = "משהו השתבש. נסה שוב.";

export function authErrorMessage(code: string | undefined): string {
  return (code && MESSAGES[code]) || GENERIC_AUTH_ERROR;
}

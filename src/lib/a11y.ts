// Shared by the accessibility menu (client) and the root layout's early script (server).
// Kept out of the "use client" file: a server component importing a value from one
// gets a client reference, not the value.
export const A11Y_KEY = "docmind:a11y";

// Shared between the browser and the chat routes. No runtime dependencies.

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type Citation = {
  /** The exact quoted text from the source. */
  quote: string;
  /** "text": the document's full text; "fields": the details the user confirmed. */
  source: "text" | "fields";
  /** Set for answers across several documents (milestone 7). */
  documentId?: string;
  documentTitle?: string;
};

export type AnswerSegment = { text: string; citations: Citation[] };

export type DocumentContext = {
  title: string;
  text: string;
  summary: string;
  fields: { label: string; value: string }[];
};

export const CHAT_LIMITS = {
  textChars: 30000,
  fields: 60,
  historyTurns: 20,
  messageChars: 4000,
} as const;

/** Joins an answer's segments back into plain text (for history and display). */
export const answerText = (segments: AnswerSegment[]) => segments.map((s) => s.text).join("");

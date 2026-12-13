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

/** A short description of one document, used to pick which documents to read. */
export type LibraryEntry = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  uploaded: string;
  summary: string;
  fields: { label: string; value: string }[];
};

/** A document sent in full for an answer across documents. */
export type CrossDocument = DocumentContext & { id: string; category: string; uploaded: string };

export const ACROSS_LIMITS = {
  /** Most documents in the index sent for selection. */
  entries: 500,
  /** Most documents read in full for one answer. */
  documents: 12,
  /** Total characters of full text across those documents. */
  totalTextChars: 150000,
  /** Below this, every document is sent directly and the selection step is skipped. */
  directTextChars: 80000,
} as const;

/** Joins an answer's segments back into plain text (for history and display). */
export const answerText = (segments: AnswerSegment[]) => segments.map((s) => s.text).join("");

export interface Flashcard {
  question: string;
  answer: string;
  hint?: string;
}

export const DEFAULT_CARD_COUNT = 10;
export const MIN_CARD_COUNT = 3;
export const MAX_CARD_COUNT = 20;
export const MAX_QUESTION_LENGTH = 200;
export const MAX_ANSWER_LENGTH = 400;
export const MAX_HINT_LENGTH = 120;

function pickText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' || typeof value === 'number') {
      const text = String(value).replace(/\s+/g, ' ').trim();
      if (text) return text;
    }
  }
  return '';
}

function shorten(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

// Count from the client may be a string (multipart field), keep it in range
export function clampCardCount(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_CARD_COUNT;
  return Math.min(Math.max(n, MIN_CARD_COUNT), MAX_CARD_COUNT);
}

function toCard(raw: unknown): Flashcard | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;

  const question = pickText(r.question, r.q, r.front, r.term);
  const answer = pickText(r.answer, r.a, r.back, r.definition);
  if (!question || !answer) return null;

  const card: Flashcard = {
    question: shorten(question, MAX_QUESTION_LENGTH),
    answer: shorten(answer, MAX_ANSWER_LENGTH),
  };
  const hint = pickText(r.hint, r.explanation);
  if (hint) card.hint = shorten(hint, MAX_HINT_LENGTH);
  return card;
}

/*
 * Clean the card list returned by the AI so the client always gets
 * [{ question, answer, hint? }]. Accepts a plain array or a wrapping
 * { flashcards | cards | questions: [...] }, common key variants
 * (front/back, q/a), drops empty and duplicate questions.
 */
export function sanitizeFlashcards(
  raw: unknown,
  max = MAX_CARD_COUNT,
): Flashcard[] {
  let data = raw;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const r = data as Record<string, unknown>;
    data = r.flashcards ?? r.cards ?? r.questions;
  }
  if (!Array.isArray(data)) return [];

  const seen = new Set<string>();
  const cards: Flashcard[] = [];
  for (const item of data) {
    const card = toCard(item);
    if (!card) continue;
    const key = card.question.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push(card);
    if (cards.length >= max) break;
  }
  return cards;
}

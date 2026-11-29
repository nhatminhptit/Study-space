import {
  clampCardCount,
  DEFAULT_CARD_COUNT,
  MAX_ANSWER_LENGTH,
  MAX_CARD_COUNT,
  MIN_CARD_COUNT,
  sanitizeFlashcards,
} from './flashcard-deck.js';

describe('sanitizeFlashcards', () => {
  it('keeps valid cards and trims spaces', () => {
    const cards = sanitizeFlashcards([
      {
        question: '  Đạo hàm là gì? ',
        answer: 'Giới hạn của tỉ số gia số',
        hint: ' Nghĩ tới giới hạn ',
      },
    ]);

    expect(cards).toEqual([
      {
        question: 'Đạo hàm là gì?',
        answer: 'Giới hạn của tỉ số gia số',
        hint: 'Nghĩ tới giới hạn',
      },
    ]);
  });

  it('accepts a wrapping object and key variants', () => {
    expect(
      sanitizeFlashcards({ flashcards: [{ front: 'A?', back: 'B' }] }),
    ).toEqual([{ question: 'A?', answer: 'B' }]);
    expect(sanitizeFlashcards({ cards: [{ q: 'C?', a: 'D' }] })).toEqual([
      { question: 'C?', answer: 'D' },
    ]);
  });

  it('drops empty, broken and duplicate cards', () => {
    const cards = sanitizeFlashcards([
      { question: 'Q1', answer: 'A1' },
      { question: 'q1', answer: 'khác' },
      { question: '', answer: 'A' },
      { question: 'Q2' },
      'text',
      null,
      [1, 2],
    ]);

    expect(cards).toEqual([{ question: 'Q1', answer: 'A1' }]);
  });

  it('limits the number of cards and long text', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      question: `Câu ${i}`,
      answer: 'x'.repeat(MAX_ANSWER_LENGTH + 50),
    }));

    const cards = sanitizeFlashcards(many);

    expect(cards).toHaveLength(MAX_CARD_COUNT);
    expect(cards[0].answer).toHaveLength(MAX_ANSWER_LENGTH);
    expect(cards[0].answer.endsWith('…')).toBe(true);
    expect(sanitizeFlashcards(many, 5)).toHaveLength(5);
  });

  it('returns an empty list for unusable data', () => {
    expect(sanitizeFlashcards(null)).toEqual([]);
    expect(sanitizeFlashcards('[]')).toEqual([]);
    expect(sanitizeFlashcards({ label: 'mindmap' })).toEqual([]);
  });
});

describe('clampCardCount', () => {
  it('uses the default for missing or bad values', () => {
    expect(clampCardCount(undefined)).toBe(DEFAULT_CARD_COUNT);
    expect(clampCardCount('abc')).toBe(DEFAULT_CARD_COUNT);
    expect(clampCardCount(0)).toBe(DEFAULT_CARD_COUNT);
  });

  it('keeps the count in range', () => {
    expect(clampCardCount('8')).toBe(8);
    expect(clampCardCount(1)).toBe(MIN_CARD_COUNT);
    expect(clampCardCount(100)).toBe(MAX_CARD_COUNT);
  });
});

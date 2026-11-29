import { request } from './http'

// 1 the backend tra ve (POST /documents/flashcards)
export interface Flashcard {
  question: string
  answer: string
  hint?: string
}

export interface FlashcardDeck {
  fileName: string
  title: string
  numPages: number
  truncated: boolean
  flashcards: Flashcard[]
}

// so the cho chon, khop gioi han backend (3-20)
export const CARD_COUNT_OPTIONS = [5, 10, 15, 20]
export const DEFAULT_CARD_COUNT = 10

// POST /documents/flashcards (multipart: file + count) -> mang cau hoi JSON
export function generateFlashcards(file: File, count = DEFAULT_CARD_COUNT) {
  const form = new FormData()
  form.append('file', file)
  form.append('count', String(count))
  return request<FlashcardDeck>('/documents/flashcards', { method: 'POST', body: form })
}

// tron thu tu the (Fisher-Yates), tra ve mang chi so moi
export function shuffledOrder(length: number, random = Math.random): number[] {
  const order = Array.from({ length }, (_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

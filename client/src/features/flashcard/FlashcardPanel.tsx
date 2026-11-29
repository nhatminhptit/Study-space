import { useEffect, useRef, useState, type DragEvent } from 'react'
import { ANALYZE_ERRORS, validatePdf } from '../../services/documents'
import {
  CARD_COUNT_OPTIONS,
  DEFAULT_CARD_COUNT,
  generateFlashcards,
  type FlashcardDeck as Deck,
} from '../../services/flashcards'
import { errorMessage } from '../../services/http'
import FlashcardDeck from './FlashcardDeck'
import './flashcard.css'

type Status =
  | { kind: 'idle' }
  | { kind: 'loading'; fileName: string }
  | { kind: 'error'; message: string }

/*
 * Tab Flashcard (T04DEF2): chon / keo tha PDF -> POST /documents/flashcards
 * (backend doc PDF + Gemini tra mang JSON cau hoi) -> render the lat de on tap.
 */
export default function FlashcardPanel() {
  const [count, setCount] = useState(DEFAULT_CARD_COUNT)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [deck, setDeck] = useState<Deck | null>(null)
  const [deckId, setDeckId] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)
  const loading = status.kind === 'loading'

  // bo qua ket qua tra ve sau khi component da bi go
  useEffect(() => () => void (requestId.current += 1), [])

  useEffect(() => {
    if (!loading) return
    const start = Date.now()
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 500)
    return () => {
      window.clearInterval(id)
      setSeconds(0)
    }
  }, [loading])

  async function handleFile(file: File | undefined) {
    if (!file || loading) return
    const invalid = validatePdf(file)
    if (invalid) {
      setStatus({ kind: 'error', message: invalid })
      return
    }

    const id = ++requestId.current
    setStatus({ kind: 'loading', fileName: file.name })
    try {
      const result = await generateFlashcards(file, count)
      if (id !== requestId.current) return
      setDeck(result)
      setDeckId((n) => n + 1)
      setStatus({ kind: 'idle' })
    } catch (err) {
      if (id !== requestId.current) return
      setStatus({ kind: 'error', message: errorMessage(err, ANALYZE_ERRORS) })
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    void handleFile(e.dataTransfer.files[0])
  }

  return (
    <div className="flashcard-panel">
      <div
        className={`fc-upload ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          if (!loading) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(e) => {
            void handleFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <label>
          Số thẻ
          <select value={count} disabled={loading} onChange={(e) => setCount(Number(e.target.value))}>
            {CARD_COUNT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="primary" disabled={loading} onClick={() => inputRef.current?.click()}>
          {loading ? 'AI đang tạo flashcard…' : deck ? 'Tạo bộ thẻ từ PDF khác' : 'Tạo flashcard từ PDF'}
        </button>
        <span className="fc-hint-text">hoặc kéo thả file PDF vào đây (tối đa 10 MB)</span>
      </div>

      <div aria-live="polite">
        {status.kind === 'loading' && (
          <p className="fc-status">
            Đang đọc <b>{status.fileName}</b> và tạo {count} câu hỏi · {seconds}s
          </p>
        )}
        {status.kind === 'error' && (
          <p className="fc-error" role="alert">
            {status.message}
          </p>
        )}
      </div>

      {deck ? (
        <>
          {deck.truncated && (
            <p className="fc-warn">Tài liệu dài, AI chỉ đọc phần đầu để tạo câu hỏi.</p>
          )}
          <FlashcardDeck key={deckId} title={deck.title || deck.fileName} cards={deck.flashcards} />
        </>
      ) : (
        status.kind === 'idle' && (
          <p className="fc-status">Tải lên một file PDF bài giảng, AI sẽ tạo bộ câu hỏi ôn tập dạng thẻ lật.</p>
        )
      )}
    </div>
  )
}

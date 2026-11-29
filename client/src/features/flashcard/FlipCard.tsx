import type { Flashcard } from '../../services/flashcards'

type Props = {
  card: Flashcard
  flipped: boolean
  known: boolean
  showHint: boolean
  onFlip: () => void
}

// 1 the lat: mat truoc cau hoi, mat sau dap an (lat bang CSS 3D)
export default function FlipCard({ card, flipped, known, showHint, onFlip }: Props) {
  return (
    <button
      type="button"
      className={`fc-card ${flipped ? 'flipped' : ''} ${known ? 'known' : ''}`}
      onClick={onFlip}
      aria-label={flipped ? 'Xem lại câu hỏi' : 'Lật xem đáp án'}
    >
      <div className="fc-card-inner">
        <div className="fc-face front" aria-hidden={flipped}>
          <span className="fc-face-label">Câu hỏi</span>
          <p>{card.question}</p>
          {showHint && card.hint && <p className="fc-face-hint">Gợi ý: {card.hint}</p>}
        </div>
        <div className="fc-face back" aria-hidden={!flipped}>
          <span className="fc-face-label">Đáp án</span>
          <p>{card.answer}</p>
        </div>
      </div>
    </button>
  )
}

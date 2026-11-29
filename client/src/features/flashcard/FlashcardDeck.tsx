import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { shuffledOrder, type Flashcard } from '../../services/flashcards'
import FlipCard from './FlipCard'

type Props = {
  title: string
  cards: Flashcard[]
}

function identity(length: number) {
  return Array.from({ length }, (_, i) => i)
}

/*
 * On tap 1 bo the: lat the, chuyen truoc/sau, tron, danh dau da nho,
 * het bo thi hien ket qua va cho on lai cac the chua nho.
 * Phim tat: Space/Enter lat, mui ten trai/phai chuyen the.
 */
export default function FlashcardDeck({ title, cards }: Props) {
  const [order, setOrder] = useState(() => identity(cards.length))
  const [pos, setPos] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [known, setKnown] = useState<Set<number>>(() => new Set())
  const [finished, setFinished] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => rootRef.current?.focus(), [])

  const index = order[pos]
  const card = cards[index]
  const isKnown = known.has(index)

  function go(next: number) {
    if (next >= order.length) {
      setFinished(true)
      return
    }
    setPos(Math.max(0, next))
    setFlipped(false)
    setShowHint(false)
  }

  function restart(nextOrder: number[]) {
    setOrder(nextOrder)
    setPos(0)
    setFlipped(false)
    setShowHint(false)
    setFinished(false)
    rootRef.current?.focus()
  }

  function toggleKnown() {
    setKnown((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function onKeyDown(e: KeyboardEvent) {
    if (finished) return
    // dang focus 1 nut thi de Space/Enter bam nut do
    const onButton = (e.target as HTMLElement).tagName === 'BUTTON'
    if (onButton && (e.key === ' ' || e.key === 'Enter')) return
    if (e.key === 'ArrowRight') go(pos + 1)
    else if (e.key === 'ArrowLeft') go(pos - 1)
    else if (e.key === ' ' || e.key === 'Enter') setFlipped((f) => !f)
    else return
    e.preventDefault()
  }

  const remaining = cards.map((_, i) => i).filter((i) => !known.has(i))

  return (
    <div className="fc-deck" ref={rootRef} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="fc-deck-head">
        <h3 title={title}>{title}</h3>
        <span className="fc-counter">
          Đã nhớ {known.size}/{cards.length}
        </span>
      </div>

      <div className="fc-progress" aria-hidden>
        <span style={{ width: `${((finished ? order.length : pos + 1) / order.length) * 100}%` }} />
      </div>

      {finished ? (
        <div className="fc-summary">
          <span>Bạn đã xem hết bộ thẻ</span>
          <strong>
            {known.size}/{cards.length} thẻ đã nhớ
          </strong>
          <div className="fc-controls">
            {remaining.length > 0 && remaining.length < cards.length && (
              <button type="button" className="primary" onClick={() => restart(remaining)}>
                Ôn lại {remaining.length} thẻ chưa nhớ
              </button>
            )}
            <button type="button" onClick={() => restart(identity(cards.length))}>
              Học lại từ đầu
            </button>
            <button type="button" onClick={() => restart(shuffledOrder(cards.length))}>
              Trộn và học lại
            </button>
          </div>
        </div>
      ) : (
        <>
          <span className="fc-counter">
            Thẻ {pos + 1} / {order.length}
          </span>

          <FlipCard
            card={card}
            flipped={flipped}
            known={isKnown}
            showHint={showHint}
            onFlip={() => setFlipped((f) => !f)}
          />

          <div className="fc-marks">
            {card.hint && !flipped && (
              <button type="button" onClick={() => setShowHint((h) => !h)}>
                {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
            )}
            <button
              type="button"
              className={`known-btn ${isKnown ? 'active' : ''}`}
              aria-pressed={isKnown}
              onClick={toggleKnown}
            >
              {isKnown ? '✓ Đã nhớ' : 'Đánh dấu đã nhớ'}
            </button>
          </div>

          <div className="fc-controls">
            <button type="button" disabled={pos === 0} onClick={() => go(pos - 1)}>
              ← Trước
            </button>
            <button type="button" onClick={() => setFlipped((f) => !f)}>
              Lật thẻ
            </button>
            <button type="button" className="primary" onClick={() => go(pos + 1)}>
              {pos === order.length - 1 ? 'Xem kết quả' : 'Tiếp →'}
            </button>
            <button type="button" className="ghost" onClick={() => restart(shuffledOrder(order.length).map((i) => order[i]))}>
              Trộn thẻ
            </button>
          </div>
          <span className="fc-keys">Phím tắt: Space lật thẻ · ← → chuyển thẻ</span>
        </>
      )}
    </div>
  )
}

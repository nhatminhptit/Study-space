import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateFlashcards, shuffledOrder } from './flashcards'

describe('shuffledOrder', () => {
  it('keeps every index exactly once', () => {
    const order = shuffledOrder(10)
    expect([...order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('uses the given random function', () => {
    // random luon 0 -> moi phan tu doi cho voi vi tri dau
    expect(shuffledOrder(3, () => 0)).toEqual([1, 2, 0])
    expect(shuffledOrder(0)).toEqual([])
  })
})

describe('generateFlashcards', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends the pdf and count as multipart', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ flashcards: [] }), { status: 201 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('localStorage', { getItem: () => null })

    const file = new File(['%PDF-'], 'bai.pdf', { type: 'application/pdf' })
    await generateFlashcards(file, 15)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/documents\/flashcards$/)
    expect(init.method).toBe('POST')
    const body = init.body as FormData
    expect(body.get('count')).toBe('15')
    expect((body.get('file') as File).name).toBe('bai.pdf')
  })
})

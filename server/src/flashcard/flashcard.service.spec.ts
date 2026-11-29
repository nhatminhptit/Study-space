import {
  BadGatewayException,
  InternalServerErrorException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { AiService } from '../ai/ai.service.js';
import type { PdfService } from '../document/pdf.service.js';
import { DEFAULT_CARD_COUNT } from './flashcard-deck.js';
import {
  FlashcardService,
  MAX_FLASHCARD_TEXT_LENGTH,
} from './flashcard.service.js';

const extracted = {
  title: 'Chương 3 - Đạo hàm',
  numPages: 2,
  text: 'Đạo hàm là giới hạn của tỉ số gia số.',
  charCount: 37,
};

function setup() {
  const pdfService = { extractText: vi.fn().mockResolvedValue(extracted) };
  const aiService = {
    generateFlashcards: vi.fn().mockResolvedValue({
      flashcards: [
        {
          question: 'Đạo hàm là gì?',
          answer: 'Giới hạn tỉ số gia số',
          hint: 'Giới hạn',
        },
        { question: 'Đạo hàm là gì?', answer: 'Trùng' },
      ],
    }),
  };
  const service = new FlashcardService(
    pdfService as unknown as PdfService,
    aiService as unknown as AiService,
  );
  return { service, pdfService, aiService };
}

describe('FlashcardService', () => {
  it('returns pdf info and cleaned flashcards', async () => {
    const { service, pdfService } = setup();
    const buffer = Buffer.from('%PDF-');

    const result = await service.fromPdf(buffer, 'Chương 3.pdf', '5');

    expect(pdfService.extractText).toHaveBeenCalledWith(buffer, 'Chương 3.pdf');
    expect(result).toEqual({
      fileName: 'Chương 3.pdf',
      title: 'Chương 3 - Đạo hàm',
      numPages: 2,
      truncated: false,
      flashcards: [
        {
          question: 'Đạo hàm là gì?',
          answer: 'Giới hạn tỉ số gia số',
          hint: 'Giới hạn',
        },
      ],
    });
  });

  it('sends title, text and clamped count to the ai', async () => {
    const { service, aiService } = setup();

    await service.fromPdf(Buffer.from(''), 'a.pdf');

    const [prompt, count] = aiService.generateFlashcards.mock.calls[0];
    expect(prompt).toContain(extracted.title);
    expect(prompt).toContain(extracted.text);
    expect(count).toBe(DEFAULT_CARD_COUNT);
  });

  it('cuts very long text before calling the ai', async () => {
    const { service, pdfService, aiService } = setup();
    const text = 'a'.repeat(MAX_FLASHCARD_TEXT_LENGTH + 500);
    pdfService.extractText.mockResolvedValue({ ...extracted, text });

    const result = await service.fromPdf(Buffer.from(''), 'a.pdf');

    expect(result.truncated).toBe(true);
    const prompt = aiService.generateFlashcards.mock.calls[0][0] as string;
    expect(prompt).not.toContain('a'.repeat(MAX_FLASHCARD_TEXT_LENGTH + 1));
  });

  it('keeps pdf errors as they are', async () => {
    const { service, pdfService, aiService } = setup();
    pdfService.extractText.mockRejectedValue(
      new UnprocessableEntityException('Không đọc được chữ trong PDF'),
    );

    await expect(
      service.fromPdf(Buffer.from(''), 'a.pdf'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(aiService.generateFlashcards).not.toHaveBeenCalled();
  });

  it('returns 502 when the ai call fails or json is broken', async () => {
    const { service, aiService } = setup();
    aiService.generateFlashcards.mockRejectedValueOnce(
      new InternalServerErrorException('Không thể gọi Google Gemini API'),
    );
    await expect(
      service.fromPdf(Buffer.from(''), 'a.pdf'),
    ).rejects.toBeInstanceOf(BadGatewayException);

    aiService.generateFlashcards.mockRejectedValueOnce(
      new SyntaxError('Unexpected token'),
    );
    await expect(
      service.fromPdf(Buffer.from(''), 'a.pdf'),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('returns 502 when the ai gives no usable card', async () => {
    const { service, aiService } = setup();
    aiService.generateFlashcards.mockResolvedValue({ flashcards: [] });

    await expect(
      service.fromPdf(Buffer.from(''), 'a.pdf'),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });
});

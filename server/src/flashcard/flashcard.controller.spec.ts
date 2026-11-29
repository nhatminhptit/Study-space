import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthGuard } from '@nestjs/passport';
import request from 'supertest';
import { AiService } from '../ai/ai.service.js';
import { buildPdf } from '../document/test-pdf.js';
import { FlashcardModule } from './flashcard.module.js';

describe('FlashcardController (POST /documents/flashcards)', () => {
  let app: INestApplication;
  const aiService = { generateFlashcards: vi.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [FlashcardModule],
    })
      .overrideGuard(AuthGuard('jwt'))
      .useValue({ canActivate: () => true })
      .overrideProvider(AiService)
      .useValue(aiService)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    aiService.generateFlashcards.mockReset();
    aiService.generateFlashcards.mockResolvedValue({
      flashcards: [{ question: 'Đạo hàm là gì?', answer: 'Giới hạn tỉ số' }],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns flashcards json for a pdf', async () => {
    const pdf = buildPdf(['Chapter 3 - Derivatives and their rules']);

    const res = await request(app.getHttpServer())
      .post('/documents/flashcards')
      .field('count', '6')
      .attach('file', pdf, {
        filename: 'Chương 3.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(201);
    expect(res.body.fileName).toBe('Chương 3.pdf');
    expect(res.body.flashcards).toEqual([
      { question: 'Đạo hàm là gì?', answer: 'Giới hạn tỉ số' },
    ]);
    expect(aiService.generateFlashcards.mock.calls[0][1]).toBe(6);
  });

  it('rejects a request without file', async () => {
    const res = await request(app.getHttpServer()).post(
      '/documents/flashcards',
    );

    expect(res.status).toBe(400);
    expect(aiService.generateFlashcards).not.toHaveBeenCalled();
  });

  it('rejects a file that is not a real pdf', async () => {
    const res = await request(app.getHttpServer())
      .post('/documents/flashcards')
      .attach('file', Buffer.from('hello'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(400);
  });

  it('returns 502 when the ai gives broken data', async () => {
    aiService.generateFlashcards.mockResolvedValue({ flashcards: 'oops' });
    const pdf = buildPdf(['Chapter 3 - Derivatives and their rules']);

    const res = await request(app.getHttpServer())
      .post('/documents/flashcards')
      .attach('file', pdf, {
        filename: 'a.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(502);
  });
});

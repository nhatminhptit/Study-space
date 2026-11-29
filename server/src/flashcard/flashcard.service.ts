import {
  BadGatewayException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { AiService } from '../ai/ai.service.js';
import { PdfService } from '../document/pdf.service.js';
import {
  clampCardCount,
  sanitizeFlashcards,
  type Flashcard,
} from './flashcard-deck.js';

export interface FlashcardDeck {
  fileName: string;
  title: string;
  numPages: number;
  truncated: boolean;
  flashcards: Flashcard[];
}

// Same limit as the mindmap flow so the AI answers fast enough
export const MAX_FLASHCARD_TEXT_LENGTH = 30_000;

const AI_ERROR = 'AI không tạo được flashcard, vui lòng thử lại sau';

/*
 * PDF -> text -> AI prompt for a JSON array of questions -> clean the
 * cards so the client can render flip cards right away.
 */
@Injectable()
export class FlashcardService {
  private readonly logger = new Logger(FlashcardService.name);

  constructor(
    private readonly pdfService: PdfService,
    private readonly aiService: AiService,
  ) {}

  async fromPdf(
    buffer: Buffer,
    fileName: string,
    count?: unknown,
  ): Promise<FlashcardDeck> {
    const pdf = await this.pdfService.extractText(buffer, fileName);
    const total = clampCardCount(count);

    const truncated = pdf.text.length > MAX_FLASHCARD_TEXT_LENGTH;
    const content = truncated
      ? pdf.text.slice(0, MAX_FLASHCARD_TEXT_LENGTH)
      : pdf.text;

    let raw: unknown;
    try {
      raw = await this.aiService.generateFlashcards(
        `Tiêu đề: ${pdf.title}\n\n${content}`,
        total,
      );
    } catch (error) {
      throw this.toAiError(error);
    }

    const flashcards = sanitizeFlashcards(raw, total);
    if (!flashcards.length) {
      this.logger.warn('AI returned no usable flashcard');
      throw new BadGatewayException('AI trả về danh sách câu hỏi không hợp lệ');
    }

    return {
      fileName,
      title: pdf.title,
      numPages: pdf.numPages,
      truncated,
      flashcards,
    };
  }

  // AI failures (model down, bad json) are upstream errors -> 502
  private toAiError(error: unknown): HttpException {
    if (error instanceof InternalServerErrorException) {
      return new BadGatewayException(error.message || AI_ERROR);
    }
    if (error instanceof HttpException) return error;
    this.logger.warn(`Flashcards failed: ${(error as Error)?.message}`);
    return new BadGatewayException(AI_ERROR);
  }
}

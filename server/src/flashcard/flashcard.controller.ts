import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  hasPdfSignature,
  PDF_FIELD_NAME,
  pdfUploadOptions,
} from '../document/pdf-upload.options.js';
import { UploadErrorFilter } from '../document/upload-error.filter.js';
import { FlashcardService } from './flashcard.service.js';

@Controller('documents')
@UseGuards(AuthGuard('jwt'))
export class FlashcardController {
  constructor(private readonly flashcardService: FlashcardService) {}

  // POST /documents/flashcards (multipart/form-data, field "file", optional "count" 3-20)
  // -> { fileName, title, numPages, truncated, flashcards: [{ question, answer, hint? }] }
  @Post('flashcards')
  @UseFilters(UploadErrorFilter)
  @UseInterceptors(FileInterceptor(PDF_FIELD_NAME, pdfUploadOptions))
  generate(
    @UploadedFile() file?: Express.Multer.File,
    @Body('count') count?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file PDF (field "file")');
    }
    if (!hasPdfSignature(file.buffer)) {
      throw new BadRequestException('File không phải PDF hợp lệ');
    }

    // Multer decodes the name as latin1, convert back so Vietnamese names work
    const fileName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    return this.flashcardService.fromPdf(file.buffer, fileName, count);
  }
}

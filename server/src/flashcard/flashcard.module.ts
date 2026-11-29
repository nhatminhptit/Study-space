import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { DocumentModule } from '../document/document.module.js';
import { FlashcardController } from './flashcard.controller.js';
import { FlashcardService } from './flashcard.service.js';

// PDF upload (DocumentModule) + Gemini (AiModule) -> flashcard deck
@Module({
  imports: [DocumentModule, AiModule],
  controllers: [FlashcardController],
  providers: [FlashcardService],
})
export class FlashcardModule {}

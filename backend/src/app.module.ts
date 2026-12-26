import { AdminController } from './admin/admin.controller.js';
import { RagService } from './rag/rag.service.js';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ChatController } from './chat/chat.controller.js';
import { GeminiService } from './chat/gemini.service.js';

@Module({
  // 20 requêtes par minute et par adresse IP, pour protéger les quotas gratuits.
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }])],
  controllers: [AppController, ChatController, AdminController],
  providers: [AppService, GeminiService, RagService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

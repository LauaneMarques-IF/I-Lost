import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { ItemsModule } from './items/items.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [PrismaModule, ItemsModule],
  controllers: [HealthController],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { ItemsModule } from './items/items.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ClaimsModule } from './claims/claims.module.js';
import { AdminModule } from './admin/admin.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';

@Module({
  imports: [PrismaModule, AuthModule, ItemsModule, ClaimsModule, AdminModule, NotificationsModule],
  controllers: [HealthController],
})
export class AppModule {}

import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { UserRole } from '../generated/prisma/client.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { AdminService } from './admin.service.js';
import { DecideClaimDto } from './dto/decide-claim.dto.js';
import { ReviewItemDto } from './dto/review-item.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  overview() {
    return this.adminService.overview();
  }

  @Get('items')
  listItems() {
    return this.adminService.listItems();
  }

  @Patch('items/:id/review')
  reviewItem(@Param('id') id: string, @Body() data: ReviewItemDto) {
    return this.adminService.reviewItem(id, data);
  }

  @Get('claims')
  listClaims() {
    return this.adminService.listClaims();
  }

  @Patch('claims/:id/decision')
  decideClaim(@Param('id') id: string, @Body() data: DecideClaimDto) {
    return this.adminService.decideClaim(id, data);
  }
}

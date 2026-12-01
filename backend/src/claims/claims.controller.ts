import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, SessionUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreateClaimDto } from './dto/create-claim.dto.js';
import { ClaimsService } from './claims.service.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class ClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Post('items/:itemId/claims')
  create(
    @Param('itemId') itemId: string,
    @CurrentUser() user: SessionUser,
    @Body() data: CreateClaimDto,
  ) {
    return this.claimsService.create(itemId, user.id, data);
  }

  @Get('claims/mine')
  findMine(@CurrentUser() user: SessionUser) {
    return this.claimsService.findMine(user.id);
  }
}

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ClaimRequestStatus, ItemStatus, NotificationType } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateClaimDto } from './dto/create-claim.dto.js';

@Injectable()
export class ClaimsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(itemId: string, requesterId: string, data: CreateClaimDto) {
    const item = await this.prisma.item.findFirst({
      where: {
        id: itemId,
        status: { in: [ItemStatus.ACTIVE, ItemStatus.CLAIM_REQUESTED] },
      },
      select: { id: true, title: true, reporterId: true },
    });

    if (!item) {
      throw new NotFoundException('This item is not available for recovery requests.');
    }
    if (item.reporterId === requesterId) {
      throw new ConflictException('You cannot request the recovery of your own announcement.');
    }

    const existingRequest = await this.prisma.claimRequest.findFirst({
      where: { itemId, requesterId, status: ClaimRequestStatus.PENDING },
      select: { id: true },
    });
    if (existingRequest) {
      throw new ConflictException('You already have a pending request for this item.');
    }

    return this.prisma.$transaction(async (transaction) => {
      const claim = await transaction.claimRequest.create({
        data: {
          itemId,
          requesterId,
          message: data.message.trim(),
        },
      });

      await transaction.item.update({
        where: { id: itemId },
        data: { status: ItemStatus.CLAIM_REQUESTED },
      });

      if (item.reporterId) {
        await transaction.notification.create({
          data: {
            userId: item.reporterId,
            claimRequestId: claim.id,
            type: NotificationType.CLAIM_RECEIVED,
            title: 'Nova solicitação de recuperação',
            message: `Alguém enviou detalhes sobre “${item.title}”. A equipe do campus analisará o pedido.`,
          },
        });
      }
      return claim;
    });
  }

  findMine(requesterId: string) {
    return this.prisma.claimRequest.findMany({
      where: { requesterId },
      include: {
        item: {
          select: { id: true, title: true, category: true, location: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

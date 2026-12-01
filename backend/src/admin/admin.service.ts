import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ClaimRequestStatus,
  ItemStatus,
  NotificationType,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DecideClaimDto } from './dto/decide-claim.dto.js';
import { ReviewItemDto } from './dto/review-item.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const [pendingItems, activeItems, pendingClaims, returnedItems] = await Promise.all([
      this.prisma.item.count({ where: { status: ItemStatus.PENDING_REVIEW } }),
      this.prisma.item.count({ where: { status: ItemStatus.ACTIVE } }),
      this.prisma.claimRequest.count({ where: { status: ClaimRequestStatus.PENDING } }),
      this.prisma.item.count({ where: { status: ItemStatus.RETURNED } }),
    ]);

    return { pendingItems, activeItems, pendingClaims, returnedItems };
  }

  listItems() {
    return this.prisma.item.findMany({
      where: { status: ItemStatus.PENDING_REVIEW },
      include: { reporter: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async reviewItem(id: string, data: ReviewItemDto) {
    const item = await this.prisma.item.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Item not found.');
    }
    if (item.status !== ItemStatus.PENDING_REVIEW) {
      throw new ConflictException('This item has already been reviewed.');
    }

    return this.prisma.item.update({
      where: { id },
      data: {
        status: data.decision === 'APPROVE' ? ItemStatus.ACTIVE : ItemStatus.REJECTED,
      },
      include: { reporter: { select: { id: true, name: true, email: true } } },
    });
  }

  listClaims() {
    return this.prisma.claimRequest.findMany({
      where: { status: ClaimRequestStatus.PENDING },
      include: {
        item: { select: { id: true, title: true, category: true, location: true, status: true } },
        requester: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async decideClaim(id: string, data: DecideClaimDto) {
    return this.prisma.$transaction(async (transaction) => {
      const claim = await transaction.claimRequest.findUnique({
        where: { id },
        include: {
          item: { select: { id: true, title: true, reporterId: true } },
          requester: { select: { id: true } },
        },
      });
      if (!claim) {
        throw new NotFoundException('Recovery request not found.');
      }
      if (claim.status !== ClaimRequestStatus.PENDING) {
        throw new ConflictException('This recovery request has already been reviewed.');
      }

      const approved = data.decision === 'APPROVE';
      const updatedClaim = await transaction.claimRequest.update({
        where: { id },
        data: {
          status: approved ? ClaimRequestStatus.APPROVED : ClaimRequestStatus.REJECTED,
          adminNote: data.adminNote?.trim() || null,
        },
      });

      if (approved) {
        const otherPendingRequests = await transaction.claimRequest.findMany({
          where: {
            itemId: claim.itemId,
            id: { not: id },
            status: ClaimRequestStatus.PENDING,
          },
          select: { id: true, requesterId: true },
        });
        await transaction.claimRequest.updateMany({
          where: {
            itemId: claim.itemId,
            id: { not: id },
            status: ClaimRequestStatus.PENDING,
          },
          data: {
            status: ClaimRequestStatus.REJECTED,
            adminNote: 'The item was assigned to another recovery request.',
          },
        });
        await transaction.item.update({
          where: { id: claim.itemId },
          data: { status: ItemStatus.RETURNED },
        });
        await transaction.notification.createMany({
          data: [
            {
              userId: claim.requester.id,
              claimRequestId: id,
              type: NotificationType.CLAIM_APPROVED,
              title: 'Solicitação aprovada',
              message: `Seu pedido para “${claim.item.title}” foi aprovado. Combine a entrega com a equipe responsável do IFAL Campus Viçosa.`,
            },
            ...(claim.item.reporterId && claim.item.reporterId !== claim.requester.id
              ? [{
                  userId: claim.item.reporterId,
                  claimRequestId: id,
                  type: NotificationType.CLAIM_APPROVED,
                  title: 'Recuperação aprovada',
                  message: `A solicitação para “${claim.item.title}” foi aprovada. Combine a entrega com a equipe responsável do IFAL Campus Viçosa.`,
                }]
              : []),
            ...otherPendingRequests.map((other) => ({
              userId: other.requesterId,
              claimRequestId: other.id,
              type: NotificationType.CLAIM_REJECTED,
              title: 'Solicitação encerrada',
              message: `Outra solicitação foi aprovada para “${claim.item.title}”. Se precisar, fale com a equipe responsável do campus.`,
            })),
          ],
        });
      } else {
        const remainingRequests = await transaction.claimRequest.count({
          where: { itemId: claim.itemId, status: ClaimRequestStatus.PENDING },
        });
        await transaction.item.update({
          where: { id: claim.itemId },
          data: {
            status: remainingRequests > 0 ? ItemStatus.CLAIM_REQUESTED : ItemStatus.ACTIVE,
          },
        });
        await transaction.notification.createMany({
          data: [
            {
              userId: claim.requester.id,
              claimRequestId: id,
              type: NotificationType.CLAIM_REJECTED,
              title: 'Solicitação não aprovada',
              message: data.adminNote?.trim()
                ? `O pedido para “${claim.item.title}” não foi aprovado. Observação da equipe: ${data.adminNote.trim().slice(0, 250)}`
                : `O pedido para “${claim.item.title}” não foi aprovado. Se precisar, fale com a equipe responsável do campus.`,
            },
            ...(claim.item.reporterId && claim.item.reporterId !== claim.requester.id
              ? [{
                  userId: claim.item.reporterId,
                  claimRequestId: id,
                  type: NotificationType.CLAIM_REJECTED,
                  title: 'Solicitação analisada',
                  message: `A solicitação para “${claim.item.title}” não foi aprovada. O anúncio voltou a ficar disponível.`,
                }]
              : []),
          ],
        });
      }

      return updatedClaim;
    });
  }
}

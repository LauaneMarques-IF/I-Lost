import { Injectable } from '@nestjs/common';
import { ItemStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateItemDto } from './dto/create-item.dto.js';
import { ListItemsDto } from './dto/list-items.dto.js';

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: ListItemsDto) {
    const where: Prisma.ItemWhereInput = {
      status: { in: [ItemStatus.ACTIVE, ItemStatus.CLAIM_REQUESTED] },
      ...(query.type ? { type: query.type } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
              { location: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.item.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: query.take,
    });
  }

  findOne(id: string) {
    return this.prisma.item.findFirst({
      where: { id, status: { in: [ItemStatus.ACTIVE, ItemStatus.CLAIM_REQUESTED] } },
    });
  }

  create(data: CreateItemDto, reporterId: string, imageUrl?: string) {
    return this.prisma.item.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim() || null,
        type: data.type,
        category: data.category,
        location: data.location.trim(),
        occurredAt: new Date(data.occurredAt),
        reporterId,
        imageUrl,
      },
    });
  }
}

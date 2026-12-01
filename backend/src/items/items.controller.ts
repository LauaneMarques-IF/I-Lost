import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import multer from 'multer';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { CreateItemDto } from './dto/create-item.dto.js';
import { ListItemsDto } from './dto/list-items.dto.js';
import { ItemsService } from './items.service.js';
import { CurrentUser, SessionUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

const uploadsDirectory = resolve(process.cwd(), 'uploads', 'items');
mkdirSync(uploadsDirectory, { recursive: true });

const extensionByMimeType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const uploadOptions: any = {
  storage: multer.diskStorage({
    destination: uploadsDirectory,
    filename: (_request: unknown, file: { mimetype: string }, callback: (error: Error | null, name: string) => void) => {
      callback(null, `${randomUUID()}${extensionByMimeType[file.mimetype]}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request: unknown, file: { mimetype: string }, callback: (error: Error | null, accepted: boolean) => void) => {
    if (!extensionByMimeType[file.mimetype]) {
      callback(new BadRequestException('Use uma imagem JPEG, PNG ou WebP.'), false);
      return;
    }
    callback(null, true);
  },
};

interface UploadedPhoto { filename: string }

@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get()
  findAll(@Query() query: ListItemsDto) {
    return this.itemsService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const item = await this.itemsService.findOne(id);
    if (!item) {
      throw new NotFoundException('Item not found.');
    }
    return item;
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('photo', uploadOptions))
  create(
    @Body() data: CreateItemDto,
    @CurrentUser() user: SessionUser,
    @UploadedFile() photo?: UploadedPhoto,
  ) {
    const imageUrl = photo ? `/uploads/items/${photo.filename}` : undefined;
    return this.itemsService.create(data, user.id, imageUrl);
  }
}

import { Body, Controller, Get, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { CreateItemDto } from './dto/create-item.dto.js';
import { ListItemsDto } from './dto/list-items.dto.js';
import { ItemsService } from './items.service.js';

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
  create(@Body() data: CreateItemDto) {
    return this.itemsService.create(data);
  }
}

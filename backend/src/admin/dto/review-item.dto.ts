import { IsIn } from 'class-validator';

export class ReviewItemDto {
  @IsIn(['APPROVE', 'REJECT'])
  decision!: 'APPROVE' | 'REJECT';
}

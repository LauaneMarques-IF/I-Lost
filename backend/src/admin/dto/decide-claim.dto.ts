import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class DecideClaimDto {
  @IsIn(['APPROVE', 'REJECT'])
  decision!: 'APPROVE' | 'REJECT';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;
}

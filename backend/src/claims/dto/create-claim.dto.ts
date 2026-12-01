import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateClaimDto {
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  message!: string;
}

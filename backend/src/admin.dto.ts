import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class AdminLoginDto {
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;
}

export class CreateAdminDto {
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
    message: 'Password must include lowercase and uppercase letters, a number, and a symbol.',
  })
  password!: string;
}

export class UpdateSubmissionDto {
  @IsOptional()
  @IsString()
  @Matches(/^(pending|reviewed|resolved)$/)
  status?: 'pending' | 'reviewed' | 'resolved';

  @IsString()
  @MaxLength(5000)
  notes!: string;
}

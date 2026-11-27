import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class CreateUserDto {
  @IsString()
  @MinLength(3, { message: 'Username minimal 3 karakter.' })
  @MaxLength(60)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'Username hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung.',
  })
  username: string;

  @IsString()
  @MinLength(2, { message: 'Nama lengkap minimal 2 karakter.' })
  @MaxLength(120)
  nama_lengkap: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter.' })
  @MaxLength(100)
  password: string;

  @IsEnum(Role, { message: 'Role harus SUPER_ADMIN, ADMIN, atau USER.' })
  role: Role;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'Username hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung.',
  })
  username?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nama_lengkap?: string;

  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Password baru minimal 6 karakter.' })
  @MaxLength(100)
  password?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}


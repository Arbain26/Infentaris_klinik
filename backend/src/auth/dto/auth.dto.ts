import { IsString, MinLength, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  username: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  old_password: string;

  @IsString()
  @MinLength(6, { message: 'Password baru minimal 6 karakter.' })
  @MaxLength(100)
  new_password: string;
}


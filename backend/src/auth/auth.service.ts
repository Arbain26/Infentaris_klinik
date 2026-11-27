import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword, signJwt, verifyPassword } from './auth.crypto.js';
import { ChangePasswordDto, LoginDto } from './dto/auth.dto.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Membuat 5 akun awal (1 Super Admin, 2 Admin, 2 User) jika tabel users masih kosong.
   */
  async onModuleInit() {
    try {
      const count = await this.prisma.user.count();
      if (count === 0) {
        const defaultAccounts: Array<{
          username: string;
          nama_lengkap: string;
          password: string;
          role: Role;
        }> = [
          {
            username: 'superadmin',
            nama_lengkap: 'Super Admin Klinik',
            password: process.env.DEFAULT_SUPERADMIN_PASSWORD || 'SuperAdmin#2026',
            role: Role.SUPER_ADMIN,
          },
          {
            username: 'admin1',
            nama_lengkap: 'Admin Editor 1',
            password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin1#2026',
            role: Role.ADMIN,
          },
          {
            username: 'admin2',
            nama_lengkap: 'Admin Editor 2',
            password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin2#2026',
            role: Role.ADMIN,
          },
          {
            username: 'user1',
            nama_lengkap: 'User Viewer 1',
            password: process.env.DEFAULT_USER_PASSWORD || 'User1#2026',
            role: Role.USER,
          },
          {
            username: 'user2',
            nama_lengkap: 'User Viewer 2',
            password: process.env.DEFAULT_USER_PASSWORD || 'User2#2026',
            role: Role.USER,
          },
        ];

        for (const acc of defaultAccounts) {
          await this.prisma.user.create({
            data: {
              username: acc.username,
              nama_lengkap: acc.nama_lengkap,
              password_hash: hashPassword(acc.password),
              role: acc.role,
              is_active: true,
            },
          });
        }
        this.logger.log('✅ Berhasil inisialisasi 5 akun awal (1 Super Admin, 2 Admin, 2 User).');
      }
    } catch (err: any) {
      this.logger.warn(
        `⚠️ Lewati seeding users otomatis (pastikan npx prisma db push sudah dijalankan): ${err?.message || err}`,
      );
    }
  }

  async login(dto: LoginDto) {
    const username = dto.username.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { username } });

    if (!user || !verifyPassword(dto.password, user.password_hash)) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('Akun Anda sedang dinonaktifkan oleh Super Admin.');
    }

    const token = signJwt({
      sub: user.id,
      username: user.username,
      role: user.role,
    });

    return {
      success: true,
      message: 'Login berhasil.',
      access_token: token,
      user: {
        id: user.id,
        username: user.username,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        is_active: user.is_active,
      },
    };
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        nama_lengkap: true,
        role: true,
        is_active: true,
        created_at: true,
      },
    });
    if (!user) throw new UnauthorizedException('Pengguna tidak ditemukan.');
    return { success: true, data: user };
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Pengguna tidak ditemukan.');

    if (!verifyPassword(dto.old_password, user.password_hash)) {
      throw new BadRequestException('Password lama tidak sesuai.');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { password_hash: hashPassword(dto.new_password) },
    });

    return { success: true, message: 'Password berhasil diperbarui.' };
  }
}


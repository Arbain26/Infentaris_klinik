import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword } from '../auth/auth.crypto.js';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto.js';

const USER_SELECT = {
  id: true,
  username: true,
  nama_lengkap: true,
  role: true,
  is_active: true,
  created_at: true,
  updated_at: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      select: USER_SELECT,
      orderBy: [{ role: 'asc' }, { id: 'asc' }],
    });
    return { success: true, data: users };
  }

  async create(dto: CreateUserDto) {
    const username = dto.username.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { username } });
    if (existing) {
      throw new ConflictException(`Username "${username}" sudah terdaftar.`);
    }

    const created = await this.prisma.user.create({
      data: {
        username,
        nama_lengkap: dto.nama_lengkap.trim(),
        password_hash: hashPassword(dto.password),
        role: dto.role,
        is_active: dto.is_active ?? true,
      },
      select: USER_SELECT,
    });

    return {
      success: true,
      message: `Akun "${created.username}" (${created.role}) berhasil dibuat.`,
      data: created,
    };
  }

  async update(id: number, dto: UpdateUserDto, actorId: number) {
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    // Lindungi akun Super Admin terakhir agar tidak terdemote atau dinonaktifkan
    if (target.role === Role.SUPER_ADMIN) {
      const willDemote = dto.role && dto.role !== Role.SUPER_ADMIN;
      const willDeactivate = dto.is_active === false;
      if (willDemote || willDeactivate) {
        const activeSuperAdmins = await this.prisma.user.count({
          where: { role: Role.SUPER_ADMIN, is_active: true },
        });
        if (activeSuperAdmins <= 1) {
          throw new BadRequestException(
            'Tidak dapat mengubah role atau menonaktifkan satu-satunya Super Admin aktif.',
          );
        }
      }
    }

    let nextUsername = target.username;
    if (dto.username !== undefined) {
      nextUsername = dto.username.trim().toLowerCase();
      if (nextUsername !== target.username) {
        const dup = await this.prisma.user.findUnique({ where: { username: nextUsername } });
        if (dup) throw new ConflictException(`Username "${nextUsername}" sudah digunakan.`);
      }
    }

    if (id === actorId && dto.is_active === false) {
      throw new BadRequestException('Anda tidak dapat menonaktifkan akun yang sedang digunakan.');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        username: nextUsername,
        nama_lengkap: dto.nama_lengkap !== undefined ? dto.nama_lengkap.trim() : target.nama_lengkap,
        role: dto.role ?? target.role,
        is_active: dto.is_active ?? target.is_active,
        ...(dto.password ? { password_hash: hashPassword(dto.password) } : {}),
      },
      select: USER_SELECT,
    });

    return {
      success: true,
      message: `Data akun "${updated.username}" berhasil diperbarui.`,
      data: updated,
    };
  }

  async remove(id: number, actorId: number) {
    if (id === actorId) {
      throw new BadRequestException('Anda tidak dapat menghapus akun Anda sendiri.');
    }

    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    if (target.role === Role.SUPER_ADMIN) {
      const superAdminCount = await this.prisma.user.count({
        where: { role: Role.SUPER_ADMIN },
      });
      if (superAdminCount <= 1) {
        throw new BadRequestException('Tidak dapat menghapus satu-satunya Super Admin.');
      }
    }

    await this.prisma.user.delete({ where: { id } });
    return {
      success: true,
      message: `Akun "${target.username}" berhasil dihapus.`,
    };
  }
}


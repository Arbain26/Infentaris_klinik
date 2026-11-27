import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Menandai endpoint dapat diakses tanpa login JWT. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Membatasi akses endpoint hanya untuk role tertentu. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);


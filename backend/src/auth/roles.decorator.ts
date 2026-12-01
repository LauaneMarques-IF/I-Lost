import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../generated/prisma/client.js';

export const ROLES_KEY = 'i-lost-roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

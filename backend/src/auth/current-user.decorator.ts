import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../generated/prisma/client.js';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser =>
    context.switchToHttp().getRequest<{ user: SessionUser }>().user,
);

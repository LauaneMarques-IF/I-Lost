import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { SessionUser } from './current-user.decorator.js';

interface SessionRequest {
  headers: { cookie?: string; authorization?: string };
  user?: SessionUser;
}

function tokenFromRequest(request: SessionRequest): string | undefined {
  const authorization = request.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    return authorization.slice('Bearer '.length);
  }

  const sessionCookie = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('i_lost_session='));

  if (!sessionCookie) {
    return undefined;
  }

  try {
    return decodeURIComponent(sessionCookie.slice('i_lost_session='.length));
  } catch {
    return undefined;
  }
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const token = tokenFromRequest(request);

    if (!token) {
      throw new UnauthorizedException('Sign in with your IFAL account to continue.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, name: true, email: true, role: true },
      });

      if (!user) {
        throw new UnauthorizedException();
      }

      request.user = user;
      return true;
    } catch {
      throw new UnauthorizedException('Your session is invalid or expired.');
    }
  }
}

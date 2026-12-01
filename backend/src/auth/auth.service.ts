import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../prisma/prisma.service.js';
import { GoogleCredentialDto } from './dto/google-credential.dto.js';

const ALLOWED_DOMAINS = new Set(['ifal.edu.br', 'aluno.ifal.edu.br']);

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async signInWithGoogle(data: GoogleCredentialDto) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId || clientId.includes('your-web-client-id')) {
      throw new ServiceUnavailableException('Google sign-in has not been configured yet.');
    }

    let payload;
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: data.credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Google could not verify this sign-in.');
    }

    const email = payload?.email?.trim().toLowerCase();
    const emailDomain = email?.slice(email.lastIndexOf('@') + 1);
    const hostedDomain = payload?.hd?.toLowerCase();

    if (
      !payload?.sub ||
      payload.email_verified !== true ||
      !email ||
      !email.includes('@') ||
      !hostedDomain ||
      !ALLOWED_DOMAINS.has(hostedDomain) ||
      emailDomain !== hostedDomain
    ) {
      throw new UnauthorizedException('Use a verified IFAL institutional Google account.');
    }

    const user = await this.prisma.user.upsert({
      where: { googleSub: payload.sub },
      create: {
        googleSub: payload.sub,
        email,
        name: payload.name?.trim().slice(0, 120) || email,
      },
      update: {
        email,
        name: payload.name?.trim().slice(0, 120) || email,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    const sessionToken = await this.jwtService.signAsync({}, { subject: user.id });
    return { sessionToken, user };
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) {
      throw new UnauthorizedException('The account is no longer available.');
    }
    return user;
  }
}

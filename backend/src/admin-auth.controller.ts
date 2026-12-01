import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Repository } from 'typeorm';
import { AdminLoginDto } from './admin.dto';
import { AdminRequest, AdminSessionGuard, ADMIN_SESSION_COOKIE, hashSessionToken } from './admin-auth';
import { Admin } from './admin.entity';
import { AdminSession } from './admin-session.entity';

const scrypt = promisify(scryptCallback);
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

interface AdminResponse {
  setHeader(name: string, value: string): void;
}

async function verifyPassword(password: string, salt: string, hash: string): Promise<boolean> {
  const actual = await scrypt(password, salt, 64) as Buffer;
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function cookieOptions(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DURATION_MS / 1000}${secure}`;
}

@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    @InjectRepository(Admin)
    private readonly admins: Repository<Admin>,
    @InjectRepository(AdminSession)
    private readonly sessions: Repository<AdminSession>,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: AdminLoginDto, @Res({ passthrough: true }) response: AdminResponse) {
    const admin = await this.admins.findOneBy({ email: body.email, isActive: true });
    const valid = admin
      ? await verifyPassword(body.password, admin.passwordSalt, admin.passwordHash)
      : await verifyPassword(body.password, 'invalid-user-salt', '0'.repeat(128));
    if (!admin || !valid) throw new UnauthorizedException('Invalid email or password.');

    const token = randomBytes(32).toString('base64url');
    await this.sessions.save(this.sessions.create({
      id: randomUUID(),
      adminId: admin.id,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
    }));
    response.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=${token}; ${cookieOptions()}`);
    return this.publicAdmin(admin);
  }

  @Get('me')
  @UseGuards(AdminSessionGuard)
  me(@Req() request: AdminRequest) {
    return this.publicAdmin(request.admin);
  }

  @Post('logout')
  @UseGuards(AdminSessionGuard)
  @HttpCode(200)
  async logout(@Req() request: AdminRequest, @Res({ passthrough: true }) response: AdminResponse) {
    await this.sessions.delete(request.adminSession.id);
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    response.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
    return { success: true };
  }

  private publicAdmin(admin: Admin) {
    return { id: admin.id, email: admin.email };
  }
}

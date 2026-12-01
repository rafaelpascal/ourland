import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { Repository } from 'typeorm';
import { Admin } from './admin.entity';
import { AdminSession } from './admin-session.entity';

export interface AdminRequest extends Request {
  admin: Admin;
  adminSession: AdminSession;
}

interface Request {
  headers: { cookie?: string };
}

export const ADMIN_SESSION_COOKIE = 'admin_session';

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function getSessionToken(request: Request): string | undefined {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return undefined;
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_SESSION_COOKIE}=`));
  return cookie?.slice(ADMIN_SESSION_COOKIE.length + 1);
}

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(
    @InjectRepository(AdminSession)
    private readonly sessions: Repository<AdminSession>,
    @InjectRepository(Admin)
    private readonly admins: Repository<Admin>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const token = getSessionToken(request);
    if (!token) throw new UnauthorizedException('Please sign in.');

    const session = await this.sessions.findOne({
      where: { tokenHash: hashSessionToken(token) },
    });
    if (!session || session.expiresAt <= new Date()) {
      if (session) await this.sessions.delete(session.id);
      throw new UnauthorizedException('Your session has expired. Please sign in again.');
    }

    const admin = await this.admins.findOneBy({ id: session.adminId, isActive: true });
    if (!admin) {
      await this.sessions.delete(session.id);
      throw new UnauthorizedException('This admin account is disabled.');
    }
    request.admin = admin;
    request.adminSession = session;
    return true;
  }
}

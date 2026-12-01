import {
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Body,
  Req,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, randomUUID, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { Repository } from 'typeorm';
import { CreateAdminDto } from './admin.dto';
import { AdminRequest, AdminSessionGuard } from './admin-auth';
import { Admin } from './admin.entity';
import { AdminSession } from './admin-session.entity';

const scrypt = promisify(scryptCallback);

@Controller('admin/admins')
@UseGuards(AdminSessionGuard)
export class AdminsController {
  constructor(
    @InjectRepository(Admin)
    private readonly admins: Repository<Admin>,
    @InjectRepository(AdminSession)
    private readonly sessions: Repository<AdminSession>,
  ) {}

  @Get()
  async list() {
    const admins = await this.admins.find({
      select: { id: true, email: true, isActive: true, createdAt: true },
      order: { createdAt: 'ASC' },
    });
    return admins;
  }

  @Post()
  async create(@Body() body: CreateAdminDto) {
    if (await this.admins.exists({ where: { email: body.email } })) {
      throw new ConflictException('An admin with this email already exists.');
    }
    const passwordSalt = randomBytes(32).toString('hex');
    const passwordHash = await scrypt(body.password, passwordSalt, 64) as Buffer;
    const admin = await this.admins.save(this.admins.create({
      id: randomUUID(),
      email: body.email,
      passwordHash: passwordHash.toString('hex'),
      passwordSalt,
      isActive: true,
    }));
    return { id: admin.id, email: admin.email, isActive: admin.isActive, createdAt: admin.createdAt };
  }

  @Patch(':id/disable')
  async disable(@Param('id', new ParseUUIDPipe()) id: string, @Req() request: AdminRequest) {
    if (id === request.admin.id) {
      throw new BadRequestException('You cannot disable your own admin account.');
    }
    const admin = await this.admins.findOneBy({ id });
    if (!admin) throw new NotFoundException('Admin account not found.');
    if (!admin.isActive) return { success: true };

    if (await this.admins.countBy({ isActive: true }) <= 1) {
      throw new BadRequestException('At least one active admin account must remain.');
    }
    admin.isActive = false;
    await this.admins.save(admin);
    await this.sessions.delete({ adminId: id });
    return { success: true };
  }
}

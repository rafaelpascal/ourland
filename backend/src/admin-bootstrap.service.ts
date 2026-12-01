import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, randomUUID, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { Repository } from 'typeorm';
import { Admin } from './admin.entity';

const scrypt = promisify(scryptCallback);

@Injectable()
export class AdminBootstrapService implements OnModuleInit {
  constructor(
    @InjectRepository(Admin)
    private readonly admins: Repository<Admin>,
  ) {}

  async onModuleInit(): Promise<void> {
    if (await this.admins.exists()) return;

    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!email && !password) return;
    if (!email || !password) {
      throw new Error('Set both BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to bootstrap the first admin.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email address.');
    }
    if (password.length < 12 || password.length > 128) {
      throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be between 12 and 128 characters.');
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/.test(password)) {
      throw new Error('BOOTSTRAP_ADMIN_PASSWORD must include lowercase and uppercase letters, a number, and a symbol.');
    }

    const passwordSalt = randomBytes(32).toString('hex');
    const passwordHash = await scrypt(password, passwordSalt, 64) as Buffer;
    await this.admins.save(this.admins.create({
      id: randomUUID(),
      email,
      passwordHash: passwordHash.toString('hex'),
      passwordSalt,
      isActive: true,
    }));
    console.info(`Created initial administrator ${email}. Remove the bootstrap credentials from the environment.`);
  }
}

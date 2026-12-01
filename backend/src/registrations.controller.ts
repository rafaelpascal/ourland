import { Body, Controller, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { CreateRegistrationDto } from './registration.dto';
import { Registration } from './registration.entity';

@Controller('registrations')
export class RegistrationsController {
  constructor(@InjectRepository(Registration) private readonly registrations: Repository<Registration>) {}

  @Post()
  async create(@Body() body: CreateRegistrationDto) {
    const record = await this.registrations.save(this.registrations.create({
      ...body,
      id: randomUUID(),
    }));
    return { referenceId: record.id, createdAt: record.createdAt };
  }
}

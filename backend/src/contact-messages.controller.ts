import { Body, Controller, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { CreateContactMessageDto } from './contact-message.dto';
import { ContactMessage } from './contact-message.entity';

@Controller('contact-messages')
export class ContactMessagesController {
  constructor(
    @InjectRepository(ContactMessage)
    private readonly messages: Repository<ContactMessage>,
  ) {}

  @Post()
  async create(@Body() body: CreateContactMessageDto) {
    const record = await this.messages.save(this.messages.create({
      ...body,
      id: randomUUID(),
    }));
    return { referenceId: record.id, createdAt: record.createdAt };
  }
}

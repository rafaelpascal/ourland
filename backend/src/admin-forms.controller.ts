import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Res,
  UseGuards,
  Body,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { UpdateSubmissionDto } from './admin.dto';
import { AdminSessionGuard } from './admin-auth';
import { ContactMessage } from './contact-message.entity';
import { Registration } from './registration.entity';

type SubmissionType = 'registrations' | 'contact-messages';
type SubmissionStatus = 'pending' | 'reviewed' | 'resolved';

interface AdminResponse {
  setHeader(name: string, value: string): void;
}

function parseType(type: string | undefined): SubmissionType {
  if (type === 'registrations' || type === 'contact-messages') return type;
  throw new BadRequestException('Type must be registrations or contact-messages.');
}

function csvCell(value: unknown): string {
  let text = value instanceof Date ? value.toISOString() : String(value ?? '');
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

@Controller('admin/forms')
@UseGuards(AdminSessionGuard)
export class AdminFormsController {
  constructor(
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
    @InjectRepository(ContactMessage)
    private readonly messages: Repository<ContactMessage>,
  ) {}

  @Get()
  async list(
    @Query('type') rawType: string,
    @Query('search') search = '',
    @Query('status') status?: string,
    @Query('page') rawPage = '1',
  ) {
    const type = parseType(rawType);
    if (status && !['pending', 'reviewed', 'resolved'].includes(status)) {
      throw new BadRequestException('Status must be pending, reviewed or resolved.');
    }
    const page = Math.max(1, Math.min(100000, Number.parseInt(rawPage, 10) || 1));
    const limit = 50;
    const repository = type === 'registrations' ? this.registrations : this.messages;
    const query = repository.createQueryBuilder('submission');
    if (status) query.andWhere('submission.status = :status', { status });
    const trimmedSearch = search.trim().slice(0, 200);
    if (trimmedSearch) {
      query.andWhere(new Brackets((where) => {
        const pattern = `%${trimmedSearch}%`;
        where.where('submission.id::text ILIKE :search', { search: pattern });
        if (type === 'registrations') {
          where.orWhere('submission."firstName" ILIKE :search')
            .orWhere('submission."lastName" ILIKE :search')
            .orWhere('submission.email ILIKE :search');
        } else {
          where.orWhere('submission.fname ILIKE :search')
            .orWhere('submission.lname ILIKE :search')
            .orWhere('submission.email ILIKE :search')
            .orWhere('submission.subject ILIKE :search');
        }
      }));
    }
    const [items, total] = await query
      .orderBy('submission."createdAt"', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { items, total, page, limit };
  }

  @Patch(':type/:id')
  async update(
    @Param('type') rawType: string,
    @Param('id') id: string,
    @Body() body: UpdateSubmissionDto,
  ) {
    const type = parseType(rawType);
    const repository = type === 'registrations' ? this.registrations : this.messages;
    const result = await repository.update({ id }, {
      status: body.status as SubmissionStatus,
      notes: body.notes,
    });
    if (!result.affected) throw new NotFoundException('Submission not found.');
    return repository.findOneByOrFail({ id });
  }

  @Delete(':type/:id')
  async remove(@Param('type') rawType: string, @Param('id') id: string) {
    const type = parseType(rawType);
    const repository = type === 'registrations' ? this.registrations : this.messages;
    const result = await repository.delete({ id });
    if (!result.affected) throw new NotFoundException('Submission not found.');
    return { success: true };
  }

  @Get('export/csv')
  async exportCsv(@Query('type') rawType: string, @Res({ passthrough: true }) response: AdminResponse) {
    const type = parseType(rawType);
    const headers = type === 'registrations'
      ? ['id', 'firstName', 'lastName', 'nyscCertNo', 'votersCardNo', 'stateOfResidence', 'email', 'whatsapp', 'notes', 'createdAt']
      : ['id', 'fname', 'lname', 'email', 'phone', 'subject', 'message', 'notes', 'createdAt'];
    let rows: string[];
    if (type === 'registrations') {
      const items = await this.registrations.find({ order: { createdAt: 'DESC' } });
      rows = items.map((item) => [
        item.id, item.firstName, item.lastName, item.nyscCertNo, item.votersCardNo,
        item.stateOfResidence, item.email, item.whatsapp, item.notes, item.createdAt,
      ].map(csvCell).join(','));
    } else {
      const items = await this.messages.find({ order: { createdAt: 'DESC' } });
      rows = items.map((item) => [
        item.id, item.fname, item.lname, item.email, item.phone, item.subject,
        item.message, item.notes, item.createdAt,
      ].map(csvCell).join(','));
    }
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader('Content-Disposition', `attachment; filename="${type}.csv"`);
    return [headers.map(csvCell).join(','), ...rows].join('\r\n');
  }
}

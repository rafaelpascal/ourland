import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Admin } from './admin.entity';
import { AdminSession } from './admin-session.entity';
import { AdminBootstrapService } from './admin-bootstrap.service';
import { AdminAuthController } from './admin-auth.controller';
import { AdminFormsController } from './admin-forms.controller';
import { AdminAndSubmissionManagement1796131000000 } from './admin.migration';
import { AdminsController } from './admins.controller';
import { ContactMessage } from './contact-message.entity';
import { ContactMessages1796130000000 } from './contact-messages.migration';
import { ContactMessagesController } from './contact-messages.controller';
import { Registration } from './registration.entity';
import { InitialRegistration1796083200000 } from './initial-registration.migration';
import { RegistrationsController } from './registrations.controller';
import { HealthController } from './health.controller';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      ...(process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : {
        host: process.env.POSTGRES_HOST ?? 'localhost',
        port: Number(process.env.POSTGRES_PORT ?? 5432),
        username: process.env.POSTGRES_USER ?? 'postgres',
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB ?? 'ourland-api',
      }),
      ssl: process.env.POSTGRES_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
      extra: { max: 5 },
      entities: [Registration, ContactMessage, Admin, AdminSession],
      migrations: [
        InitialRegistration1796083200000,
        ContactMessages1796130000000,
        AdminAndSubmissionManagement1796131000000,
      ],
      migrationsRun: true,
      synchronize: false,
      retryAttempts: 3,
    }),
    TypeOrmModule.forFeature([Registration, ContactMessage, Admin, AdminSession]),
  ],
  controllers: [
    HealthController,
    RegistrationsController,
    ContactMessagesController,
    AdminAuthController,
    AdminFormsController,
    AdminsController,
  ],
  providers: [AdminBootstrapService],
})
export class AppModule {}

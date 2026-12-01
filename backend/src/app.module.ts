import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContactMessage } from './contact-message.entity';
import { ContactMessages1796130000000 } from './contact-messages.migration';
import { ContactMessagesController } from './contact-messages.controller';
import { Registration } from './registration.entity';
import { InitialRegistration1796083200000 } from './initial-registration.migration';
import { RegistrationsController } from './registrations.controller';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.POSTGRES_HOST ?? 'localhost',
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      username: process.env.POSTGRES_USER ?? 'postgres',
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB ?? 'ourland-api',
      entities: [Registration, ContactMessage],
      migrations: [InitialRegistration1796083200000, ContactMessages1796130000000],
      migrationsRun: true,
      synchronize: false,
      retryAttempts: 3,
    }),
    TypeOrmModule.forFeature([Registration, ContactMessage]),
  ],
  controllers: [RegistrationsController, ContactMessagesController],
})
export class AppModule {}

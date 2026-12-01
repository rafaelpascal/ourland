import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAndSubmissionManagement1796131000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "admins" (
      "id" uuid PRIMARY KEY,
      "email" varchar(254) NOT NULL UNIQUE,
      "passwordHash" varchar(256) NOT NULL,
      "passwordSalt" varchar(64) NOT NULL,
      "isActive" boolean NOT NULL DEFAULT true,
      "createdAt" timestamptz NOT NULL DEFAULT now(),
      "updatedAt" timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`CREATE TABLE "admin_sessions" (
      "id" uuid PRIMARY KEY,
      "adminId" uuid NOT NULL REFERENCES "admins"("id") ON DELETE CASCADE,
      "tokenHash" varchar(64) NOT NULL UNIQUE,
      "expiresAt" timestamptz NOT NULL,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`ALTER TABLE "registrations"
      ADD COLUMN "status" varchar(20) NOT NULL DEFAULT 'pending',
      ADD COLUMN "notes" text NOT NULL DEFAULT '',
      ADD CONSTRAINT "registrations_status_check" CHECK ("status" IN ('pending', 'reviewed', 'resolved'))`);
    await queryRunner.query(`ALTER TABLE "contact_messages"
      ADD COLUMN "status" varchar(20) NOT NULL DEFAULT 'pending',
      ADD COLUMN "notes" text NOT NULL DEFAULT '',
      ADD CONSTRAINT "contact_messages_status_check" CHECK ("status" IN ('pending', 'reviewed', 'resolved'))`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "contact_messages"
      DROP CONSTRAINT "contact_messages_status_check",
      DROP COLUMN "notes",
      DROP COLUMN "status"`);
    await queryRunner.query(`ALTER TABLE "registrations"
      DROP CONSTRAINT "registrations_status_check",
      DROP COLUMN "notes",
      DROP COLUMN "status"`);
    await queryRunner.query('DROP TABLE "admin_sessions"');
    await queryRunner.query('DROP TABLE "admins"');
  }
}

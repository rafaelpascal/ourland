import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactMessages1796130000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "contact_messages" (
      "id" uuid PRIMARY KEY,
      "fname" varchar(100) NOT NULL,
      "lname" varchar(100) NOT NULL,
      "email" varchar(254) NOT NULL,
      "phone" varchar(30) NOT NULL DEFAULT '',
      "subject" varchar(50) NOT NULL,
      "message" text NOT NULL,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "contact_messages"');
  }
}

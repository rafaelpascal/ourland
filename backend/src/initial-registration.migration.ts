import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialRegistration1796083200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "registrations" (
      "id" uuid PRIMARY KEY,
      "firstName" varchar(100) NOT NULL,
      "lastName" varchar(100) NOT NULL,
      "nyscCertNo" varchar(50) NOT NULL,
      "votersCardNo" varchar(50) NOT NULL,
      "stateOfResidence" varchar(30) NOT NULL,
      "email" varchar(254) NOT NULL,
      "whatsapp" varchar(14) NOT NULL,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "registrations"');
  }
}

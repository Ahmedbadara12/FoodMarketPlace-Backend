import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserRefreshTokenHash1783680100000 implements MigrationInterface {
  name = 'AddUserRefreshTokenHash1783680100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "refreshTokenHash" character varying(255)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "refreshTokenHash"`);
  }
}

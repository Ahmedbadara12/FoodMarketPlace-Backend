import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSurpriseBagImageUrl1783680600000 implements MigrationInterface {
  name = 'AddSurpriseBagImageUrl1783680600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "surprise_bags" ADD "imageUrl" character varying(500)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP COLUMN "imageUrl"`);
  }
}

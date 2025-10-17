import { MigrationInterface, QueryRunner } from 'typeorm'

export class JobTypePreference1738953288403 implements MigrationInterface {
  name = 'JobTypePreference1738953288403'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`job_type_preference\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`user\` CHANGE \`user_type\` \`user_type\` enum ('Contracting Companies', 'Professionals', 'contractor', 'specialist', 'vendor', 'client', 'admin') NOT NULL DEFAULT 'client'`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` CHANGE \`user_type\` \`user_type\` enum ('contractor', 'specialist', 'vendor', 'client', 'admin') NOT NULL DEFAULT 'client'`
    )
    await queryRunner.query(
      `ALTER TABLE \`user\` DROP COLUMN \`job_type_preference\``
    )
  }
}

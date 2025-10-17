import { MigrationInterface, QueryRunner } from 'typeorm'

export class JobState1724830340531 implements MigrationInterface {
  name = 'JobState1724830340531'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`state\` enum ('active', 'filled', 'draft') NOT NULL DEFAULT 'active'`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`state\``)
  }
}

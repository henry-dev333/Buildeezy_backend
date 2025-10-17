import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdatedJobStatus1724939999203 implements MigrationInterface {
  name = 'UpdatedJobStatus1724939999203'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` CHANGE \`state\` \`state\` enum ('active', 'filled', 'draft', 'completed') NOT NULL DEFAULT 'active'`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` CHANGE \`state\` \`state\` enum ('active', 'filled', 'draft') NOT NULL DEFAULT 'active'`
    )
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm'

export class BannedState1739857817893 implements MigrationInterface {
  name = 'BannedState1739857817893'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` CHANGE \`status\` \`status\` enum ('0', '1', '2', '3', '4') NOT NULL DEFAULT '0'`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` CHANGE \`status\` \`status\` enum ('0', '1', '2', '3') NOT NULL DEFAULT '0'`
    )
  }
}

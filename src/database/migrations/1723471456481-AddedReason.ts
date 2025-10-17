import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddedReason1723471456481 implements MigrationInterface {
  name = 'AddedReason1723471456481'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user_veriff_sessions\` ADD \`reason\` varchar(255) NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user_veriff_sessions\` DROP COLUMN \`reason\``
    )
  }
}

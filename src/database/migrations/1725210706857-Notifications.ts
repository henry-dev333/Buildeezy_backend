import { MigrationInterface, QueryRunner } from 'typeorm'

export class Notifications1725210706857 implements MigrationInterface {
  name = 'Notifications1725210706857'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`push_devices\` DROP COLUMN \`created_at\``
    )
    await queryRunner.query(
      `ALTER TABLE \`push_devices\` ADD \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`push_devices\` DROP COLUMN \`created_at\``
    )
    await queryRunner.query(
      `ALTER TABLE \`push_devices\` ADD \`created_at\` timestamp(0) NULL`
    )
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm'

export class IsPasswordChanged1724662865953 implements MigrationInterface {
  name = 'IsPasswordChanged1724662865953'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` DROP COLUMN \`is_password_changed\``
    )
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`is_password_changed\` tinyint NOT NULL DEFAULT 1`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` DROP COLUMN \`is_password_changed\``
    )
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`is_password_changed\` varchar(255) NOT NULL DEFAULT '1'`
    )
  }
}

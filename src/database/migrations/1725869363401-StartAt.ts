import { MigrationInterface, QueryRunner } from 'typeorm'

export class StartAt1725869363401 implements MigrationInterface {
  name = 'StartAt1725869363401'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`start_at\` timestamp(3) NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`start_at\``
    )
  }
}

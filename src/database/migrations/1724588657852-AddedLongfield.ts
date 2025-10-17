import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddedLongfield1724588657852 implements MigrationInterface {
  name = 'AddedLongfield1724588657852'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`description\``)
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`description\` text NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`description\``)
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`description\` varchar(255) NULL`
    )
  }
}

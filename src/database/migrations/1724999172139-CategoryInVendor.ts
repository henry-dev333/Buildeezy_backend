import { MigrationInterface, QueryRunner } from 'typeorm'

export class CategoryInVendor1724999172139 implements MigrationInterface {
  name = 'CategoryInVendor1724999172139'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`vendor_additional_infos\` ADD \`category\` varchar(255) NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`vendor_additional_infos\` DROP COLUMN \`category\``
    )
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm'

export class Budget1725955026406 implements MigrationInterface {
  name = 'Budget1725955026406'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`budget\` varchar(255) NOT NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`budget\``)
  }
}

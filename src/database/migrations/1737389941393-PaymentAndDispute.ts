import { MigrationInterface, QueryRunner } from 'typeorm'

export class PaymentAndDispute1737389941393 implements MigrationInterface {
  name = 'PaymentAndDispute1737389941393'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`payment_and_disputes\` ADD \`is_completed\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`payment_and_disputes\` ADD \`has_worked_checked\` varchar(255) NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`payment_and_disputes\` DROP COLUMN \`has_worked_checked\``
    )
    await queryRunner.query(
      `ALTER TABLE \`payment_and_disputes\` DROP COLUMN \`is_completed\``
    )
  }
}

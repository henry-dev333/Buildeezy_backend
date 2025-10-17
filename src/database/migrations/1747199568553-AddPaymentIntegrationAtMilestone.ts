import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPaymentIntegrationAtMilestone1747199568553
  implements MigrationInterface
{
  name = "AddPaymentIntegrationAtMilestone1747199568553";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`currency\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`payment_detail_request\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`payment_details\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`payment_id\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`payment_method_provider\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`payment_status\` varchar(255) NULL DEFAULT 'unpaid'`
    );
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`currency\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` CHANGE \`state\` \`state\` enum ('pending', 'rejected', 'accepted', 'pending_payment', 'active', 'partial', 'completed', 'disputed', 'payment_requested') NOT NULL DEFAULT 'pending'`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` CHANGE \`state\` \`state\` enum ('pending', 'rejected', 'accepted', 'active', 'partial', 'completed', 'disputed', 'payment_requested') NOT NULL DEFAULT 'pending'`
    );
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`currency\``);
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`payment_status\``
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`payment_method_provider\``
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`payment_id\``
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`payment_details\``
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`payment_detail_request\``
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`currency\``
    );
  }
}

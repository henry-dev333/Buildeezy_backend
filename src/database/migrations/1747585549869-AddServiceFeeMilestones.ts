import { MigrationInterface, QueryRunner } from "typeorm";

export class AddServiceFeeMilestones1747585549869
  implements MigrationInterface
{
  name = "AddServiceFeeMilestones1747585549869";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`service_fees\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`total_amount\` varchar(255) NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`total_amount\``
    );
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`service_fees\``
    );
  }
}

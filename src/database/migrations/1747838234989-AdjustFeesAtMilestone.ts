import { MigrationInterface, QueryRunner } from "typeorm";

export class AdjustFeesAtMilestone1747838234989 implements MigrationInterface {
  name = "AdjustFeesAtMilestone1747838234989";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`platform_fees\` varchar(255) NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`platform_fees\``
    );
  }
}

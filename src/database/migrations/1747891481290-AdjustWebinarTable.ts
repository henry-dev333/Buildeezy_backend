import { MigrationInterface, QueryRunner } from "typeorm";

export class AdjustWebinarTable1747891481290 implements MigrationInterface {
  name = "AdjustWebinarTable1747891481290";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` CHANGE \`media_file\` \`call_to_action_url\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`call_to_action_url\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`call_to_action_url\` varchar(255) NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`call_to_action_url\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`call_to_action_url\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` CHANGE \`call_to_action_url\` \`media_file\` varchar(255) NULL`
    );
  }
}

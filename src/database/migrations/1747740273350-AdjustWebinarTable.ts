import { MigrationInterface, QueryRunner } from "typeorm";

export class AdjustWebinarTable1747740273350 implements MigrationInterface {
  name = "AdjustWebinarTable1747740273350";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`audience_types\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`professions\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`assets\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`business_name\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`webinar_id\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`brand_logo\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`ad_duration_in_days\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`banner\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`theme\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`font_style\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`agenda\` text NULL`
    );
    await queryRunner.query(`ALTER TABLE \`webinars\` ADD \`faqs\` json NULL`);
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`call_to_action\` varchar(255) NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`call_to_action\``
    );
    await queryRunner.query(`ALTER TABLE \`webinars\` DROP COLUMN \`faqs\``);
    await queryRunner.query(`ALTER TABLE \`webinars\` DROP COLUMN \`agenda\``);
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`font_style\``
    );
    await queryRunner.query(`ALTER TABLE \`webinars\` DROP COLUMN \`theme\``);
    await queryRunner.query(`ALTER TABLE \`webinars\` DROP COLUMN \`banner\``);
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`ad_duration_in_days\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`brand_logo\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`webinar_id\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`business_name\``
    );
    await queryRunner.query(`ALTER TABLE \`webinars\` DROP COLUMN \`assets\``);
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`professions\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`audience_types\``
    );
  }
}

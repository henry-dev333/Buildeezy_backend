import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConfigAndPaymentForWebinarAndAds1747584949473
  implements MigrationInterface
{
  name = "AddConfigAndPaymentForWebinarAndAds1747584949473";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`config\` (\`id\` varchar(36) NOT NULL, \`key\` varchar(255) NOT NULL, \`value\` text NOT NULL, \`description\` text NULL, \`is_public\` tinyint NOT NULL DEFAULT 0, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_26489c99ddbb4c91631ef5cc79\` (\`key\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`total_days\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`total_budget\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`total_service_fees\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`payment_id\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`payment_method_provider\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`payment_data\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`payment_detail_request\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD \`payment_status\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`total_participants\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`total_duration_in_minutes\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`total_fees\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`total_services_fees\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`payment_id\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`payment_data\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`payment_method_provider\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`payment_detail_request\` json NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`payment_status\` varchar(255) NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`payment_status\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`payment_detail_request\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`payment_method_provider\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`payment_data\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`payment_id\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`total_services_fees\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`total_fees\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`total_duration_in_minutes\``
    );
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`total_participants\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`payment_status\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`payment_detail_request\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`payment_data\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`payment_method_provider\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`payment_id\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`total_service_fees\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`total_budget\``
    );
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP COLUMN \`total_days\``
    );
    await queryRunner.query(`DROP TABLE \`config\``);
  }
}

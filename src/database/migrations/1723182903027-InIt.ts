import { MigrationInterface, QueryRunner } from 'typeorm'

export class InIt1723182903027 implements MigrationInterface {
  name = 'InIt1723182903027'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`client_additional_infos\` (\`user_id\` int NOT NULL, \`verification_type\` varchar(255) NULL, \`verification_doc\` varchar(255) NULL, \`residence_doc\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`contractor_additional_infos\` (\`user_id\` int NOT NULL, \`category\` varchar(255) NULL, \`experience_level\` varchar(255) NULL, \`verification_type\` varchar(255) NULL, \`verification_doc\` varchar(255) NULL, \`contact_type\` json NULL, \`prefer_contacted_time\` json NULL, \`currency\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`specialist_additional_infos\` (\`user_id\` int NOT NULL, \`category\` varchar(255) NULL, \`experience_level\` varchar(255) NULL, \`verification_type\` varchar(255) NULL, \`verification_doc\` varchar(255) NULL, \`contact_type\` json NULL, \`prefer_contacted_time\` json NULL, \`currency\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`vendor_additional_infos\` (\`user_id\` int NOT NULL, \`selling_product_type\` json NULL, \`is_deliver\` varchar(255) NOT NULL DEFAULT 'no', \`verification_type\` varchar(255) NULL, \`verification_doc\` varchar(255) NULL, \`company_details\` json NULL, \`contact_type\` json NULL, \`opening_hours\` json NULL, \`currency\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`past_clients\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`name\` varchar(255) NULL, \`email\` varchar(255) NULL, \`phone_number\` varchar(255) NULL, \`document\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`user_veriff_sessions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`session_id\` varchar(255) NOT NULL, \`session_url\` text NOT NULL, \`session_token\` text NOT NULL, \`status\` varchar(255) NULL, \`response_code\` varchar(255) NULL, \`reason_code\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`reactivate_requests\` (\`id\` varchar(36) NOT NULL, \`user_id\` int NOT NULL, \`reason\` text NOT NULL, UNIQUE INDEX \`REL_1b09a2a212c409302e29428ae3\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`user\` (\`id\` int NOT NULL AUTO_INCREMENT, \`first_name\` varchar(255) NOT NULL, \`last_name\` varchar(255) NULL, \`email\` varchar(255) NOT NULL, \`user_type\` enum ('contractor', 'specialist', 'vendor', 'client') NOT NULL DEFAULT 'client', \`provider_id\` varchar(255) NULL, \`provider_type\` varchar(255) NULL, \`country\` text NULL, \`city\` text NULL, \`phone_number\` varchar(255) NOT NULL, \`description\` varchar(255) NULL, \`email_verified_at\` timestamp NULL, \`password\` varchar(255) NOT NULL, \`avatar\` varchar(255) NULL, \`status\` enum ('0', '1', '2', '3') NOT NULL DEFAULT '0', \`other_category\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_e12875dfb3b1d92d7d7c5377e2\` (\`email\`), UNIQUE INDEX \`IDX_01eea41349b6c9275aec646eee\` (\`phone_number\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`user_categories\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`type\` varchar(255) NOT NULL, \`slug\` varchar(255) NOT NULL, \`icon\` varchar(255) NULL, \`status\` int NOT NULL DEFAULT '1', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`product_categories\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`slug\` varchar(255) NOT NULL, \`icon\` varchar(255) NULL, \`status\` int NOT NULL DEFAULT '1', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`otp_tokens\` (\`id\` varchar(36) NOT NULL, \`family\` text NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`refresh_tokens\` (\`id\` varchar(36) NOT NULL, \`user_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `ALTER TABLE \`client_additional_infos\` ADD CONSTRAINT \`FK_ef27c9a98cef38b4fc53e03a609\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`contractor_additional_infos\` ADD CONSTRAINT \`FK_e43683850e7d97489ec7facaa1c\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`specialist_additional_infos\` ADD CONSTRAINT \`FK_ddc934c5da4e40c21833bd4c0c7\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`vendor_additional_infos\` ADD CONSTRAINT \`FK_68d7fec5ad1e10da38692485539\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD CONSTRAINT \`FK_06acd5dc440099a4fc2c7481919\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`user_veriff_sessions\` ADD CONSTRAINT \`FK_23b88847e88676137bd86484e85\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`reactivate_requests\` ADD CONSTRAINT \`FK_1b09a2a212c409302e29428ae3f\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`reactivate_requests\` DROP FOREIGN KEY \`FK_1b09a2a212c409302e29428ae3f\``
    )
    await queryRunner.query(
      `ALTER TABLE \`user_veriff_sessions\` DROP FOREIGN KEY \`FK_23b88847e88676137bd86484e85\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP FOREIGN KEY \`FK_06acd5dc440099a4fc2c7481919\``
    )
    await queryRunner.query(
      `ALTER TABLE \`vendor_additional_infos\` DROP FOREIGN KEY \`FK_68d7fec5ad1e10da38692485539\``
    )
    await queryRunner.query(
      `ALTER TABLE \`specialist_additional_infos\` DROP FOREIGN KEY \`FK_ddc934c5da4e40c21833bd4c0c7\``
    )
    await queryRunner.query(
      `ALTER TABLE \`contractor_additional_infos\` DROP FOREIGN KEY \`FK_e43683850e7d97489ec7facaa1c\``
    )
    await queryRunner.query(
      `ALTER TABLE \`client_additional_infos\` DROP FOREIGN KEY \`FK_ef27c9a98cef38b4fc53e03a609\``
    )
    await queryRunner.query(`DROP TABLE \`refresh_tokens\``)
    await queryRunner.query(`DROP TABLE \`otp_tokens\``)
    await queryRunner.query(`DROP TABLE \`product_categories\``)
    await queryRunner.query(`DROP TABLE \`user_categories\``)
    await queryRunner.query(
      `DROP INDEX \`IDX_01eea41349b6c9275aec646eee\` ON \`user\``
    )
    await queryRunner.query(
      `DROP INDEX \`IDX_e12875dfb3b1d92d7d7c5377e2\` ON \`user\``
    )
    await queryRunner.query(`DROP TABLE \`user\``)
    await queryRunner.query(
      `DROP INDEX \`REL_1b09a2a212c409302e29428ae3\` ON \`reactivate_requests\``
    )
    await queryRunner.query(`DROP TABLE \`reactivate_requests\``)
    await queryRunner.query(`DROP TABLE \`user_veriff_sessions\``)
    await queryRunner.query(`DROP TABLE \`past_clients\``)
    await queryRunner.query(`DROP TABLE \`vendor_additional_infos\``)
    await queryRunner.query(`DROP TABLE \`specialist_additional_infos\``)
    await queryRunner.query(`DROP TABLE \`contractor_additional_infos\``)
    await queryRunner.query(`DROP TABLE \`client_additional_infos\``)
  }
}

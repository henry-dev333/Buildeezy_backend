import { MigrationInterface, QueryRunner } from "typeorm";

export class GenerateCatalogueTable1746506776460 implements MigrationInterface {
  name = "GenerateCatalogueTable1746506776460";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`catalogue_type\` (\`id\` int NOT NULL AUTO_INCREMENT, \`category_id\` int NOT NULL, \`is_active\` tinyint NOT NULL DEFAULT 1, \`title\` varchar(255) NOT NULL, \`image\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`catalogue_category\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(255) NOT NULL, \`image\` varchar(255) NULL, \`is_active\` tinyint NOT NULL DEFAULT 1, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`catalogue_images\` (\`id\` int NOT NULL AUTO_INCREMENT, \`catalogue_id\` int NOT NULL, \`image_url\` varchar(255) NOT NULL, \`is_primary\` tinyint NOT NULL DEFAULT 0, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`catalogueId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`catalogue_reviews\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`rating\` int NOT NULL, \`title\` text NOT NULL, \`description\` text NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`catalogue_id\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`catalogue\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`category_id\` int NOT NULL, \`type_id\` int NOT NULL, \`title\` varchar(255) NOT NULL, \`is_active\` tinyint NOT NULL DEFAULT 1, \`description\` text NOT NULL, \`product_information_file\` varchar(255) NULL, \`price\` decimal NOT NULL, \`promotion_price\` decimal NOT NULL, \`average_ratings\` decimal NOT NULL DEFAULT '0', \`total_ratings\` int NOT NULL DEFAULT '0', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`categoryId\` int NULL, \`typeId\` int NULL, \`userId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );

    await queryRunner.query(
      `ALTER TABLE \`catalogue_type\` ADD CONSTRAINT \`FK_bbfaeed62353f4bc8287387304c\` FOREIGN KEY (\`category_id\`) REFERENCES \`catalogue_category\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` ADD CONSTRAINT \`FK_3e824f312fc594a1d79e6d9319a\` FOREIGN KEY (\`catalogueId\`) REFERENCES \`catalogue\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_reviews\` ADD CONSTRAINT \`FK_338e05f49f6474c4b6dc85120a2\` FOREIGN KEY (\`catalogue_id\`) REFERENCES \`catalogue\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_473d6fd2c8bd6726a921712fb26\` FOREIGN KEY (\`categoryId\`) REFERENCES \`catalogue_category\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_427eb8139a9384ceb2ddefac495\` FOREIGN KEY (\`typeId\`) REFERENCES \`catalogue_type\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_75b49d3535a351f1cdcb77781f9\` FOREIGN KEY (\`userId\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_75b49d3535a351f1cdcb77781f9\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_427eb8139a9384ceb2ddefac495\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_473d6fd2c8bd6726a921712fb26\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_reviews\` DROP FOREIGN KEY \`FK_338e05f49f6474c4b6dc85120a2\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` DROP FOREIGN KEY \`FK_3e824f312fc594a1d79e6d9319a\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_type\` DROP FOREIGN KEY \`FK_bbfaeed62353f4bc8287387304c\``
    );

    await queryRunner.query(`DROP TABLE \`catalogue\``);
    await queryRunner.query(`DROP TABLE \`catalogue_reviews\``);
    await queryRunner.query(`DROP TABLE \`catalogue_images\``);
    await queryRunner.query(`DROP TABLE \`catalogue_category\``);
    await queryRunner.query(`DROP TABLE \`catalogue_type\``);
  }
}

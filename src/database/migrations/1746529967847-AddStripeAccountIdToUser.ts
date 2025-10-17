import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStripeAccountIdToUser1746529967847
  implements MigrationInterface
{
  name = "AddStripeAccountIdToUser1746529967847";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` DROP FOREIGN KEY \`FK_3e824f312fc594a1d79e6d9319a\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_427eb8139a9384ceb2ddefac495\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_473d6fd2c8bd6726a921712fb26\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_75b49d3535a351f1cdcb77781f9\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` DROP COLUMN \`catalogueId\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP COLUMN \`categoryId\``
    );
    await queryRunner.query(`ALTER TABLE \`catalogue\` DROP COLUMN \`typeId\``);
    await queryRunner.query(`ALTER TABLE \`catalogue\` DROP COLUMN \`userId\``);
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`stripe_account_id\` varchar(255) NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` ADD CONSTRAINT \`FK_dbae82708f0e2549ac584b026eb\` FOREIGN KEY (\`catalogue_id\`) REFERENCES \`catalogue\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_230a7cdb861faf089c866550510\` FOREIGN KEY (\`category_id\`) REFERENCES \`catalogue_category\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_48a36b43a13bfc914272e6abe7e\` FOREIGN KEY (\`type_id\`) REFERENCES \`catalogue_type\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_294d6be1062f173179d9e4b5647\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_294d6be1062f173179d9e4b5647\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_48a36b43a13bfc914272e6abe7e\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP FOREIGN KEY \`FK_230a7cdb861faf089c866550510\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` DROP FOREIGN KEY \`FK_dbae82708f0e2549ac584b026eb\``
    );
    await queryRunner.query(
      `ALTER TABLE \`user\` DROP COLUMN \`stripe_account_id\``
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD \`userId\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD \`typeId\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD \`categoryId\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` ADD \`catalogueId\` int NULL`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_75b49d3535a351f1cdcb77781f9\` FOREIGN KEY (\`userId\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_473d6fd2c8bd6726a921712fb26\` FOREIGN KEY (\`categoryId\`) REFERENCES \`catalogue_category\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD CONSTRAINT \`FK_427eb8139a9384ceb2ddefac495\` FOREIGN KEY (\`typeId\`) REFERENCES \`catalogue_type\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`catalogue_images\` ADD CONSTRAINT \`FK_3e824f312fc594a1d79e6d9319a\` FOREIGN KEY (\`catalogueId\`) REFERENCES \`catalogue\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
  }
}

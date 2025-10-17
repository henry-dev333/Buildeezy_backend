import { MigrationInterface, QueryRunner } from "typeorm";

export class RevertUserCountryCityRelation1742849626918 implements MigrationInterface {
    name = 'RevertUserCountryCityRelation1742849626918'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` DROP FOREIGN KEY \`FK_b89cdc0829042ce01f20140eced\``);
        await queryRunner.query(`ALTER TABLE \`user\` DROP FOREIGN KEY \`FK_d0466ca4c350253867a0c708923\``);
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`country_id\``);
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`city_id\``);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`country\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`city\` json NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`city_id\` int NULL`);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`country_id\` int NULL`);
        await queryRunner.query(`ALTER TABLE \`user\` ADD CONSTRAINT \`FK_d0466ca4c350253867a0c708923\` FOREIGN KEY (\`city_id\`) REFERENCES \`cities\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`user\` ADD CONSTRAINT \`FK_b89cdc0829042ce01f20140eced\` FOREIGN KEY (\`country_id\`) REFERENCES \`countries\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}

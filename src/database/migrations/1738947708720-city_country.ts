import { MigrationInterface, QueryRunner } from "typeorm";

export class CityCountry1738947708720 implements MigrationInterface {
    name = 'CityCountry1738947708720'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`address\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`country\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`city\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`country\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`city\` json NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`address\` text NOT NULL`);
    }

}

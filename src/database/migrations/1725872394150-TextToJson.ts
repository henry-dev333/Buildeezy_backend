import { MigrationInterface, QueryRunner } from "typeorm";

export class TextToJson1725872394150 implements MigrationInterface {
    name = 'TextToJson1725872394150'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`jobs\` ADD \`country\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`jobs\` ADD \`city\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`country\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`city\` json NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`city\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`country\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`city\``);
        await queryRunner.query(`ALTER TABLE \`jobs\` ADD \`city\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`country\``);
        await queryRunner.query(`ALTER TABLE \`jobs\` ADD \`country\` text NULL`);
    }

}

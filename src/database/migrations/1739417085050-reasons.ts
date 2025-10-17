import { MigrationInterface, QueryRunner } from "typeorm";

export class Reasons1739417085050 implements MigrationInterface {
    name = 'Reasons1739417085050'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`quality_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`timeline_meeetings_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`costing_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`experince_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`quality_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`timeline_meeetings_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`costing_reason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` ADD \`experince_reason\` text NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`experince_reason\``);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`costing_reason\``);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`timeline_meeetings_reason\``);
        await queryRunner.query(`ALTER TABLE \`external_ratings\` DROP COLUMN \`quality_reason\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`experince_reason\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`costing_reason\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`timeline_meeetings_reason\``);
        await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`quality_reason\``);
    }

}

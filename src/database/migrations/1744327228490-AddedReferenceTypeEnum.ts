import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedReferenceTypeEnum1744327228490 implements MigrationInterface {
    name = 'AddedReferenceTypeEnum1744327228490'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP COLUMN \`reference_type\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD \`reference_type\` enum ('ads', 'catalog') NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP COLUMN \`reference_type\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD \`reference_type\` varchar(255) NOT NULL`);
    }

}

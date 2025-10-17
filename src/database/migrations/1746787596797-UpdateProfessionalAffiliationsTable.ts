import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProfessionalAffiliationsTable1746787596797 implements MigrationInterface {
    name = 'UpdateProfessionalAffiliationsTable1746787596797'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` CHANGE \`title\` \`title\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` CHANGE \`member_since\` \`member_since\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` ADD \`display_order\` int NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` DROP COLUMN \`display_order\``);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` CHANGE \`member_since\` \`member_since\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` CHANGE \`title\` \`title\` varchar(255) json NULL`);
    }

}

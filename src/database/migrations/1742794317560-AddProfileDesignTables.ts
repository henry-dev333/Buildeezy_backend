import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProfileDesignTables1742794317560 implements MigrationInterface {
    name = 'AddProfileDesignTables1742794317560'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS \`profile_layouts\``);

        await queryRunner.query(`CREATE TABLE \`profile_designs\` (\`user_id\` int NOT NULL, \`layout_banner\` text NULL, \`layout_theme\` varchar(255) NULL, \`layout_font\` varchar(255) NULL, \`content_slogan\` text NULL, \`content_intro_video\` text NULL, \`engagement_highlight_review\` text NULL, \`engagement_cta\` text NULL, \`interactive_approach\` text NULL, PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`reference_data\` (\`id\` int NOT NULL AUTO_INCREMENT, \`type\` varchar(50) NOT NULL, \`label\` varchar(255) NOT NULL, \`description\` text NULL, \`extra_data\` json NULL, UNIQUE INDEX \`IDX_05e7747edce70c01425896ad57\` (\`type\`, \`label\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`profile_certifications\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`title\` varchar(255) NOT NULL, \`year\` int NULL, \`organizationId\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`profile_awards\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`title\` varchar(255) NOT NULL, \`year\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`profile_skills\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`skillId\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`profile_faqs\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`question\` text NOT NULL, \`answer\` text NOT NULL, \`display_order\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`profile_designs\` ADD CONSTRAINT \`FK_42900aee096b710a062af064d00\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_certifications\` ADD CONSTRAINT \`FK_34ac6a47c323073467bce6be5f5\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_certifications\` ADD CONSTRAINT \`FK_ec13bc0f8ef438993fee9092ff4\` FOREIGN KEY (\`organizationId\`) REFERENCES \`reference_data\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_awards\` ADD CONSTRAINT \`FK_be8fbbf82cddbc0b74c0a96c583\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` ADD CONSTRAINT \`FK_39e8886238bce57030c1c4ab7d4\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` ADD CONSTRAINT \`FK_12b4cfb3a87caddb7d14981d45a\` FOREIGN KEY (\`skillId\`) REFERENCES \`reference_data\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_faqs\` ADD CONSTRAINT \`FK_d5b5af4349832a1cd125534983c\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`profile_faqs\` DROP FOREIGN KEY \`FK_d5b5af4349832a1cd125534983c\``);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` DROP FOREIGN KEY \`FK_12b4cfb3a87caddb7d14981d45a\``);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` DROP FOREIGN KEY \`FK_39e8886238bce57030c1c4ab7d4\``);
        await queryRunner.query(`ALTER TABLE \`profile_awards\` DROP FOREIGN KEY \`FK_be8fbbf82cddbc0b74c0a96c583\``);
        await queryRunner.query(`ALTER TABLE \`profile_certifications\` DROP FOREIGN KEY \`FK_ec13bc0f8ef438993fee9092ff4\``);
        await queryRunner.query(`ALTER TABLE \`profile_certifications\` DROP FOREIGN KEY \`FK_34ac6a47c323073467bce6be5f5\``);
        await queryRunner.query(`ALTER TABLE \`profile_designs\` DROP FOREIGN KEY \`FK_42900aee096b710a062af064d00\``);
        await queryRunner.query(`DROP TABLE \`profile_faqs\``);
        await queryRunner.query(`DROP TABLE \`profile_skills\``);
        await queryRunner.query(`DROP TABLE \`profile_awards\``);
        await queryRunner.query(`DROP TABLE \`profile_certifications\``);
        await queryRunner.query(`DROP INDEX \`IDX_05e7747edce70c01425896ad57\` ON \`reference_data\``);
        await queryRunner.query(`DROP TABLE \`reference_data\``);
        await queryRunner.query(`DROP TABLE \`profile_designs\``);
    }

}

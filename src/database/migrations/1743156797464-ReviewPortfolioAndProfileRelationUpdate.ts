import { MigrationInterface, QueryRunner } from "typeorm";

export class ReviewPortfolioAndProfileRelationUpdate1743156797464 implements MigrationInterface {
    name = 'ReviewPortfolioAndProfileRelationUpdate1743156797464'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`profile_skills\` DROP FOREIGN KEY \`FK_12b4cfb3a87caddb7d14981d45a\``);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` CHANGE \`skillId\` \`skill_id\` int NOT NULL`);
        await queryRunner.query(`CREATE TABLE \`professional_affiliations\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` json NULL, \`member_since\` json NULL, \`licence_number\` varchar(255) NULL, \`description\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`contractor_additional_info_id\` int NULL, \`specialist_additional_info_id\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`portfolio_files\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`url\` varchar(255) NOT NULL, \`type\` varchar(255) NOT NULL, \`size\` float NOT NULL, \`project_id\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`portfolio_projects\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(255) NOT NULL, \`role\` varchar(255) NOT NULL, \`project_description\` text NOT NULL, \`skills\` json NOT NULL, \`thumbnail\` json NULL, \`category\` varchar(255) NULL, \`status\` varchar(255) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`user_id\` int NULL, \`job_id\` varchar(36) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`review_ratings\` (\`id\` int NOT NULL AUTO_INCREMENT, \`label\` varchar(255) NOT NULL, \`rate\` float NOT NULL, \`description\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`review_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`reviews\` (\`id\` int NOT NULL AUTO_INCREMENT, \`user_id\` int NOT NULL, \`reviewed_entity\` varchar(255) NOT NULL, \`country\` varchar(255) NULL, \`city\` varchar(255) NULL, \`start_date\` date NULL, \`end_date\` date NULL, \`project_cost\` varchar(255) NULL, \`project_description\` text NULL, \`positive_feedback\` text NULL, \`suggestions_for_improvement\` text NULL, \`highlight\` tinyint NOT NULL DEFAULT 0, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`title\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`description\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`start_date\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`end_date\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`rating\` float NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`review\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP FOREIGN KEY \`FK_28c9afc7e121160f2a3c545b0d1\``);
        await queryRunner.query(`DROP INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`job_id\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`job_id\` varchar(36) NULL`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD UNIQUE INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` (\`job_id\`)`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` ADD CONSTRAINT \`FK_534e72a9037ae4f541d8ef712bd\` FOREIGN KEY (\`contractor_additional_info_id\`) REFERENCES \`contractor_additional_infos\`(\`user_id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` ADD CONSTRAINT \`FK_da3741c9fbef1ccff08c77a1441\` FOREIGN KEY (\`specialist_additional_info_id\`) REFERENCES \`specialist_additional_infos\`(\`user_id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`portfolio_files\` ADD CONSTRAINT \`FK_5ded619a7d01a04fe6d64367050\` FOREIGN KEY (\`project_id\`) REFERENCES \`portfolio_projects\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`portfolio_projects\` ADD CONSTRAINT \`FK_92dd7081ec7d5bf5127743cfbb3\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`portfolio_projects\` ADD CONSTRAINT \`FK_2e76146236c8c90106e7fead5e3\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD CONSTRAINT \`FK_28c9afc7e121160f2a3c545b0d1\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` ADD CONSTRAINT \`FK_af54190875059c8beac9e0f33a0\` FOREIGN KEY (\`skill_id\`) REFERENCES \`reference_data\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`review_ratings\` ADD CONSTRAINT \`FK_7f8effa5b0fed4a1a0665b3033d\` FOREIGN KEY (\`review_id\`) REFERENCES \`reviews\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`reviews\` ADD CONSTRAINT \`FK_728447781a30bc3fcfe5c2f1cdf\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`reviews\` DROP FOREIGN KEY \`FK_728447781a30bc3fcfe5c2f1cdf\``);
        await queryRunner.query(`ALTER TABLE \`review_ratings\` DROP FOREIGN KEY \`FK_7f8effa5b0fed4a1a0665b3033d\``);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` DROP FOREIGN KEY \`FK_af54190875059c8beac9e0f33a0\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP FOREIGN KEY \`FK_28c9afc7e121160f2a3c545b0d1\``);
        await queryRunner.query(`ALTER TABLE \`portfolio_projects\` DROP FOREIGN KEY \`FK_2e76146236c8c90106e7fead5e3\``);
        await queryRunner.query(`ALTER TABLE \`portfolio_projects\` DROP FOREIGN KEY \`FK_92dd7081ec7d5bf5127743cfbb3\``);
        await queryRunner.query(`ALTER TABLE \`portfolio_files\` DROP FOREIGN KEY \`FK_5ded619a7d01a04fe6d64367050\``);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` DROP FOREIGN KEY \`FK_da3741c9fbef1ccff08c77a1441\``);
        await queryRunner.query(`ALTER TABLE \`professional_affiliations\` DROP FOREIGN KEY \`FK_534e72a9037ae4f541d8ef712bd\``);
        await queryRunner.query(`DROP INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP INDEX \`IDX_28c9afc7e121160f2a3c545b0d\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`job_id\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD \`job_id\` varchar(255) NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` ADD CONSTRAINT \`FK_28c9afc7e121160f2a3c545b0d1\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`review\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`rating\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`end_date\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`start_date\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`description\``);
        await queryRunner.query(`ALTER TABLE \`past_clients\` DROP COLUMN \`title\``);
        await queryRunner.query(`DROP TABLE \`reviews\``);
        await queryRunner.query(`DROP TABLE \`review_ratings\``);
        await queryRunner.query(`DROP TABLE \`portfolio_projects\``);
        await queryRunner.query(`DROP TABLE \`portfolio_files\``);
        await queryRunner.query(`DROP TABLE \`professional_affiliations\``);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` CHANGE \`skill_id\` \`skillId\` int NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`profile_skills\` ADD CONSTRAINT \`FK_12b4cfb3a87caddb7d14981d45a\` FOREIGN KEY (\`skillId\`) REFERENCES \`reference_data\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}

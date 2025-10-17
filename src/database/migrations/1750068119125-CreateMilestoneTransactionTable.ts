import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMilestoneTransactionTable1750068119125 implements MigrationInterface {
    name = 'CreateMilestoneTransactionTable1750068119125'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`milestone_transactions\` (\`id\` varchar(36) NOT NULL, \`amount\` decimal(10,2) NOT NULL, \`status\` enum ('pending', 'paid', 'failed') NOT NULL DEFAULT 'pending', \`payment_type\` enum ('full', 'partial') NULL, \`stripe_payment_id\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`milestone_id\` varchar(36) NULL, \`user_id\` int NULL, \`recipient_id\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`milestone_transactions\` ADD CONSTRAINT \`FK_c9ca1dbc20f2b4eee32f3492a34\` FOREIGN KEY (\`milestone_id\`) REFERENCES \`milestones\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`milestone_transactions\` ADD CONSTRAINT \`FK_90e0d95f5cf06132efdce60a9ca\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`milestone_transactions\` ADD CONSTRAINT \`FK_4c3c232d397e26d684c8860fb20\` FOREIGN KEY (\`recipient_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`milestone_transactions\` DROP FOREIGN KEY \`FK_4c3c232d397e26d684c8860fb20\``);
        await queryRunner.query(`ALTER TABLE \`milestone_transactions\` DROP FOREIGN KEY \`FK_90e0d95f5cf06132efdce60a9ca\``);
        await queryRunner.query(`ALTER TABLE \`milestone_transactions\` DROP FOREIGN KEY \`FK_c9ca1dbc20f2b4eee32f3492a34\``);
        await queryRunner.query(`DROP TABLE \`milestone_transactions\``);
    }
}

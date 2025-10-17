import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTransactionsAndRelations1744324137096 implements MigrationInterface {
    name = 'AddTransactionsAndRelations1744324137096'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`transactions\` (\`id\` varchar(36) NOT NULL, \`reference_id\` varchar(255) NOT NULL, \`reference_type\` varchar(255) NOT NULL, \`amount\` decimal(10,2) NOT NULL, \`payment_reference_number\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`user_id\` int NULL, \`country_id\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`advertisements\` CHANGE \`state\` \`state\` enum ('active', 'expired', 'pending', 'flagged') NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_365b158cbdb7b7bc18bca4004af\` FOREIGN KEY (\`reference_id\`) REFERENCES \`advertisements\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_e9acc6efa76de013e8c1553ed2b\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_72db52876984d949c5f8192999c\` FOREIGN KEY (\`country_id\`) REFERENCES \`countries\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_72db52876984d949c5f8192999c\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_e9acc6efa76de013e8c1553ed2b\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_365b158cbdb7b7bc18bca4004af\``);
        await queryRunner.query(`ALTER TABLE \`advertisements\` CHANGE \`state\` \`state\` enum ('active', 'expired') NOT NULL DEFAULT 'active'`);
        await queryRunner.query(`DROP TABLE \`transactions\``);
    }

}

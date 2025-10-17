import { MigrationInterface, QueryRunner } from "typeorm";

export class FixTransactionReferenceConstraint1744324137097 implements MigrationInterface {
    name = 'FixTransactionReferenceConstraint1744324137097'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // First drop the existing foreign key constraint
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_365b158cbdb7b7bc18bca4004af\``);
        
        // Remove the foreign key constraint from reference_id
        await queryRunner.query(`ALTER TABLE \`transactions\` MODIFY \`reference_id\` varchar(255) NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Re-add the foreign key constraint if needed to rollback
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_365b158cbdb7b7bc18bca4004af\` FOREIGN KEY (\`reference_id\`) REFERENCES \`advertisements\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }
} 
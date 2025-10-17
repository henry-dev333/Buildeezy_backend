import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMilestoneToReferenceTypeEnum1744324137098 implements MigrationInterface {
    name = 'AddMilestoneToReferenceTypeEnum1744324137098'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // First, modify the column to be a regular varchar temporarily
        await queryRunner.query(`ALTER TABLE \`transactions\` MODIFY \`reference_type\` varchar(255) NOT NULL`);
        
        // Then, modify it back to enum with the new value
        await queryRunner.query(`ALTER TABLE \`transactions\` MODIFY \`reference_type\` enum('ads', 'catalog', 'milestone') NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Revert back to original enum
        await queryRunner.query(`ALTER TABLE \`transactions\` MODIFY \`reference_type\` varchar(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`transactions\` MODIFY \`reference_type\` enum('ads', 'catalog') NOT NULL`);
    }
} 
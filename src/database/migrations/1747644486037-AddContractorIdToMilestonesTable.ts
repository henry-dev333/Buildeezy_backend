import { MigrationInterface, QueryRunner } from "typeorm";

export class AddContractorIdToMilestonesTable1747644486037 implements MigrationInterface {
    name = 'AddContractorIdToMilestonesTable1747644486037'

    public async up(queryRunner: QueryRunner): Promise<void> {
         // 1. Add contractor_id column
         await queryRunner.query(`
            ALTER TABLE \`milestones\`
            ADD COLUMN \`contractor_id\` int NULL
        `);

        // 2. Add indexes
        await queryRunner.query(`
            CREATE INDEX \`IDX_milestones_contractor_id\` ON \`milestones\` (\`contractor_id\`)
        `);
        await queryRunner.query(`
            CREATE INDEX \`IDX_milestones_job_id\` ON \`milestones\` (\`job_id\`)
        `);

        // 3. Update contractor_id from jobs table
        await queryRunner.query(`
            UPDATE \`milestones\` m
            JOIN \`jobs\` j ON m.job_id = j.id
            SET m.contractor_id = j.contractor_id
        `);

        // 4. Add foreign key constraint
        await queryRunner.query(`
            ALTER TABLE \`milestones\`
            ADD CONSTRAINT \`FK_milestones_contractor_id_user_id\`
            FOREIGN KEY (\`contractor_id\`) REFERENCES \`user\`(\`id\`)
            ON DELETE SET NULL ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // 1. Drop foreign key
        await queryRunner.query(`
            ALTER TABLE \`milestones\`
            DROP FOREIGN KEY \`FK_milestones_contractor_id_users_id\`
        `);

        // 2. Drop indexes
        await queryRunner.query(`
            DROP INDEX \`IDX_milestones_contractor_id\` ON \`milestones\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_milestones_job_id\` ON \`milestones\`
        `);

        // 3. Drop column
        await queryRunner.query(`
            ALTER TABLE \`milestones\`
            DROP COLUMN \`contractor_id\`
        `);
    }

}

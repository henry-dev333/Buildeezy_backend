import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStartDateToBidInvitationTable1747648695431 implements MigrationInterface {
    name = 'AddStartDateToBidInvitationTable1747648695431'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`bid_invitations\`
            ADD COLUMN \`start_date\` timestamp NULL
          `);
      
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`bid_invitations\`
            DROP COLUMN \`start_date\`
          `);
    }

}

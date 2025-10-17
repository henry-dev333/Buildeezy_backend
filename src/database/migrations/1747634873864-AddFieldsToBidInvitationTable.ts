import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldsToBidInvitationTable1747634873864 implements MigrationInterface {
    name = 'AddFieldsToBidInvitationTable1747634873864'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`bid_invitations\`
            ADD COLUMN \`title\` varchar(255) NOT NULL,
            ADD COLUMN \`comments\` text NOT NULL,
            ADD COLUMN \`budget\` varchar(255) NOT NULL
          `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`bid_invitations\`
            DROP COLUMN \`title\`,
            DROP COLUMN \`comments\`,
            DROP COLUMN \`budget\`
          `);
    }

}

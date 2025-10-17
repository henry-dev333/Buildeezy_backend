import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBidInvitationNotifications1746012751693
  implements MigrationInterface
{
  name = "AddBidInvitationNotifications1746012751693";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add the new column first
    await queryRunner.query(`
            ALTER TABLE notifications 
            ADD COLUMN bid_invitation_id VARCHAR(36) NULL
        `);

    // Update the enum type to include new values
    await queryRunner.query(`
            ALTER TABLE notifications 
            MODIFY COLUMN type ENUM(
                'job_updated',
                'bid_posted',
                'bid_accepted',
                'bid_rejected',
                'bid_updated',
                'bid_cancelled',
                'job_completed',
                'job_deleted',
                'milestone_created',
                'milestone_updated',
                'milestone_accepted',
                'milestone_rejected',
                'milestone_paid_partially',
                'milestone_paid_completely',
                'milestone_in_dispute',
                'payment_requested',
                'bid_invitation_sent',
                'bid_invitation_accepted',
                'bid_invitation_rejected',
                'bid_invitation_expired'
            ) NOT NULL
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove the column
    await queryRunner.query(`
            ALTER TABLE notifications 
            DROP COLUMN bid_invitation_id
        `);

    // Revert the enum type
    await queryRunner.query(`
            ALTER TABLE notifications 
            MODIFY COLUMN type ENUM(
                'job_updated',
                'bid_posted',
                'bid_accepted',
                'bid_rejected',
                'bid_updated',
                'bid_cancelled',
                'job_completed',
                'job_deleted',
                'milestone_created',
                'milestone_updated',
                'milestone_accepted',
                'milestone_rejected',
                'milestone_paid_partially',
                'milestone_paid_completely',
                'milestone_in_dispute',
                'payment_requested'
            ) NOT NULL
        `);
  }
}

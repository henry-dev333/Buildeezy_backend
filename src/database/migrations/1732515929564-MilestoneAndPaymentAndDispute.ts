import { MigrationInterface, QueryRunner } from 'typeorm'

export class MilestoneAndPaymentAndDispute1732515929564
  implements MigrationInterface
{
  name = 'MilestoneAndPaymentAndDispute1732515929564'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`payment_and_disputes\` (\`id\` varchar(36) NOT NULL, \`state\` enum ('partial', 'completed', 'disputed') NOT NULL DEFAULT 'completed', \`has_delivered_reports_and_certifications\` varchar(255) NULL, \`satisfied_with_milestone\` varchar(255) NULL, \`full_payment_released\` varchar(255) NULL, \`amount\` varchar(255) NULL, \`source_of_query\` text NULL, \`resolution_options\` text NULL, \`options_discussed\` varchar(255) NULL, \`compromise_areas\` text NULL, \`non_compromisable_items\` text NULL, \`rectification_procedure_agreed\` varchar(255) NULL, \`any_unmovable_deadlines\` varchar(255) NULL, \`statement\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`milestone_id\` varchar(255) NOT NULL, \`documents\` json NULL, UNIQUE INDEX \`REL_0c6c818c01168a13bc5d9ebda4\` (\`milestone_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`milestones\` (\`id\` varchar(36) NOT NULL, \`state\` enum ('pending', 'rejected', 'accepted', 'active', 'partial', 'completed', 'disputed') NOT NULL DEFAULT 'pending', \`description\` text NULL, \`title\` varchar(255) NOT NULL, \`amount\` varchar(255) NOT NULL, \`due_date\` timestamp NULL, \`documents\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`job_id\` varchar(255) NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` ADD \`milestone_id\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed', 'job_deleted', 'milestone_created', 'milestone_updated', 'milestone_accepted', 'milestone_rejected', 'milestone_paid_partially', 'milestone_paid_completely', 'milestone_in_dispute') NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`payment_and_disputes\` ADD CONSTRAINT \`FK_0c6c818c01168a13bc5d9ebda48\` FOREIGN KEY (\`milestone_id\`) REFERENCES \`milestones\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD CONSTRAINT \`FK_b60d370f83418e598211094bae8\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP FOREIGN KEY \`FK_b60d370f83418e598211094bae8\``
    )
    await queryRunner.query(
      `ALTER TABLE \`payment_and_disputes\` DROP FOREIGN KEY \`FK_0c6c818c01168a13bc5d9ebda48\``
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed', 'job_deleted') NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` DROP COLUMN \`milestone_id\``
    )
    await queryRunner.query(`DROP TABLE \`milestones\``)
    await queryRunner.query(
      `DROP INDEX \`REL_0c6c818c01168a13bc5d9ebda4\` ON \`payment_and_disputes\``
    )
    await queryRunner.query(`DROP TABLE \`payment_and_disputes\``)
  }
}

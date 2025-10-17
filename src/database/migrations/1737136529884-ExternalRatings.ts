import { MigrationInterface, QueryRunner } from 'typeorm'

export class ExternalRatings1737136529884 implements MigrationInterface {
  name = 'ExternalRatings1737136529884'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_130658ef235354aaad126c093f7\``
    )
    await queryRunner.query(
      `CREATE TABLE \`external_ratings\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, \`phone_number\` varchar(255) NOT NULL, \`address\` text NOT NULL, \`start_date\` date NULL, \`end_date\` date NULL, \`cost\` varchar(255) NOT NULL, \`services\` json NULL, \`likes\` text NULL, \`dislikes\` text NULL, \`author_id\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`quality\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1', \`timeline_meeetings\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1', \`costing\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1', \`experince\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1', PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`author_id\``)
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`job_completion_rating\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`job_timeliness_rating\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`service_feedback_negative\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`service_feedback_positive\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`quality\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1'`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`timeline_meeetings\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1'`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`costing\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1'`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`experince\` enum ('1', '2', '3', '4', '5') NOT NULL DEFAULT '1'`
    )
    await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`likes\` text NULL`)
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`dislikes\` text NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`client_id\` int NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`contractor_id\` int NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`start_date\` date NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`end_date\` date NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`cost\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`services\` json NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_77e54384258e12a34faa920196d\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` CHANGE \`job_id\` \`job_id\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` CHANGE \`state\` \`state\` enum ('pending', 'rejected', 'accepted', 'active', 'partial', 'completed', 'disputed', 'payment_requested') NOT NULL DEFAULT 'pending'`
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`due_date\``
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`due_date\` date NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP FOREIGN KEY \`FK_28c9afc7e121160f2a3c545b0d1\``
    )
    await queryRunner.query(
      `DROP INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP COLUMN \`job_id\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD \`job_id\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD UNIQUE INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` (\`job_id\`)`
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed', 'job_deleted', 'milestone_created', 'milestone_updated', 'milestone_accepted', 'milestone_rejected', 'milestone_paid_partially', 'milestone_paid_completely', 'milestone_in_dispute', 'payment_requested') NOT NULL`
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_f7eea1d7d409be42d1e428e2953\` FOREIGN KEY (\`client_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_77e54384258e12a34faa920196d\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_55abd0385b55726efb87d7b302e\` FOREIGN KEY (\`contractor_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD CONSTRAINT \`FK_28c9afc7e121160f2a3c545b0d1\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`external_ratings\` ADD CONSTRAINT \`FK_3651fad05ff4987bc8aaf2f13b2\` FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`external_ratings\` DROP FOREIGN KEY \`FK_3651fad05ff4987bc8aaf2f13b2\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP FOREIGN KEY \`FK_28c9afc7e121160f2a3c545b0d1\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_55abd0385b55726efb87d7b302e\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_77e54384258e12a34faa920196d\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_f7eea1d7d409be42d1e428e2953\``
    )
    await queryRunner.query(
      `DROP INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed', 'job_deleted', 'milestone_created', 'milestone_updated', 'milestone_accepted', 'milestone_rejected', 'milestone_paid_partially', 'milestone_paid_completely', 'milestone_in_dispute') NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP INDEX \`IDX_28c9afc7e121160f2a3c545b0d\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP COLUMN \`job_id\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD \`job_id\` char(36) NULL`
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD CONSTRAINT \`FK_28c9afc7e121160f2a3c545b0d1\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` DROP COLUMN \`due_date\``
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` ADD \`due_date\` timestamp NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`milestones\` CHANGE \`state\` \`state\` enum ('pending', 'rejected', 'accepted', 'active', 'partial', 'completed', 'disputed') NOT NULL DEFAULT 'pending'`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` CHANGE \`job_id\` \`job_id\` varchar(255) NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_77e54384258e12a34faa920196d\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`services\``)
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`cost\``)
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`end_date\``)
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`start_date\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`contractor_id\``
    )
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`client_id\``)
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`dislikes\``)
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`likes\``)
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`experince\``)
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`costing\``)
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP COLUMN \`timeline_meeetings\``
    )
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`quality\``)
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`service_feedback_positive\` text NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`service_feedback_negative\` text NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`job_timeliness_rating\` enum ('poor', 'fair', 'good', 'excellent') NOT NULL DEFAULT 'good'`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`job_completion_rating\` enum ('poor', 'fair', 'good', 'excellent') NOT NULL DEFAULT 'good'`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`author_id\` int NOT NULL`
    )
    await queryRunner.query(`DROP TABLE \`external_ratings\``)
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_130658ef235354aaad126c093f7\` FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }
}

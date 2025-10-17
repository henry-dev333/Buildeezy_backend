import { MigrationInterface, QueryRunner } from 'typeorm'

export class Bids1724853890386 implements MigrationInterface {
  name = 'Bids1724853890386'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`bids\` (\`id\` varchar(36) NOT NULL, \`state\` enum ('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending', \`description\` text NULL, \`amount\` varchar(255) NOT NULL, \`documents\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`author_id\` int NOT NULL, \`job_id\` varchar(255) NOT NULL, \`rejected_at\` timestamp(3) NULL, \`accepted_at\` timestamp(3) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `ALTER TABLE \`bids\` ADD CONSTRAINT \`FK_4974ac1933361630a8b1b508554\` FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`bids\` ADD CONSTRAINT \`FK_993d7e9be6bab1e94611ad5771c\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`contractor_id\` int NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD CONSTRAINT \`FK_43dbedf09c441744202dd946164\` FOREIGN KEY (\`contractor_id\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP FOREIGN KEY \`FK_43dbedf09c441744202dd946164\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`contractor_id\``
    )
    await queryRunner.query(
      `ALTER TABLE \`bids\` DROP FOREIGN KEY \`FK_993d7e9be6bab1e94611ad5771c\``
    )
    await queryRunner.query(
      `ALTER TABLE \`bids\` DROP FOREIGN KEY \`FK_4974ac1933361630a8b1b508554\``
    )
    await queryRunner.query(`DROP TABLE \`bids\``)
  }
}

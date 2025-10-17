import { MigrationInterface, QueryRunner } from 'typeorm'

export class IsVerified1726824389704 implements MigrationInterface {
  name = 'IsVerified1726824389704'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`is_verified\` tinyint NOT NULL DEFAULT 0`
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed', 'job_deleted') NOT NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed') NOT NULL`
    )
    await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`is_verified\``)
  }
}

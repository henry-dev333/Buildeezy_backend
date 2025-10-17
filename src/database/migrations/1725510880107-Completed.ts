import { MigrationInterface, QueryRunner } from 'typeorm'

export class Completed1725510880107 implements MigrationInterface {
  name = 'Completed1725510880107'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated', 'bid_cancelled', 'job_completed') NOT NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`notifications\` CHANGE \`type\` \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated') NOT NULL`
    )
  }
}

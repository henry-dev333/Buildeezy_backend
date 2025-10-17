import { MigrationInterface, QueryRunner } from 'typeorm'

export class NotificationType1725260402508 implements MigrationInterface {
  name = 'NotificationType1725260402508'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_aef1c7aef3725068e5540f8f00\` ON \`notifications\``
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` DROP COLUMN \`type\``
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` ADD \`type\` enum ('job_updated', 'bid_posted', 'bid_accepted', 'bid_rejected', 'bid_updated') NOT NULL`
    )
    await queryRunner.query(
      `CREATE INDEX \`IDX_aef1c7aef3725068e5540f8f00\` ON \`notifications\` (\`type\`)`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_aef1c7aef3725068e5540f8f00\` ON \`notifications\``
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` DROP COLUMN \`type\``
    )
    await queryRunner.query(
      `ALTER TABLE \`notifications\` ADD \`type\` varchar(255) NOT NULL`
    )
    await queryRunner.query(
      `CREATE INDEX \`IDX_aef1c7aef3725068e5540f8f00\` ON \`notifications\` (\`type\`)`
    )
  }
}

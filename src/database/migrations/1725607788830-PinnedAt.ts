import { MigrationInterface, QueryRunner } from 'typeorm'

export class PinnedAt1725607788830 implements MigrationInterface {
  name = 'PinnedAt1725607788830'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`pinned_at\` timestamp(3) NULL`
    )
    await queryRunner.query(
      `CREATE INDEX \`IDX_ae51e25dde3b15b679ab69af95\` ON \`jobs\` (\`pinned_at\`)`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_ae51e25dde3b15b679ab69af95\` ON \`jobs\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`pinned_at\``)
  }
}

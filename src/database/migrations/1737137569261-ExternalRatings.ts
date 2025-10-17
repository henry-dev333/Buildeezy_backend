import { MigrationInterface, QueryRunner } from 'typeorm'

export class ExternalRatings1737137569261 implements MigrationInterface {
  name = 'ExternalRatings1737137569261'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`
    )
  }
}

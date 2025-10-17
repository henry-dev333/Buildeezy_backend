import { MigrationInterface, QueryRunner } from 'typeorm'

export class PastClientUpdate1725119124339 implements MigrationInterface {
  name = 'PastClientUpdate1725119124339'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD \`job_id\` CHAR(36) NULL`
    )

    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD UNIQUE INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` (\`job_id\`)`
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD CONSTRAINT \`FK_28c9afc7e121160f2a3c545b0d1\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP FOREIGN KEY \`FK_28c9afc7e121160f2a3c545b0d1\``
    )
    await queryRunner.query(
      `DROP INDEX \`REL_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP INDEX \`IDX_28c9afc7e121160f2a3c545b0d\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP COLUMN \`job_id\``
    )
  }
}

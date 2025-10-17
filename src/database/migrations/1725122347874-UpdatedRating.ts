import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdatedRating1725122347874 implements MigrationInterface {
  name = 'UpdatedRating1725122347874'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_77e54384258e12a34faa920196d\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD UNIQUE INDEX \`IDX_77e54384258e12a34faa920196\` (\`job_id\`)`
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`REL_77e54384258e12a34faa920196\` ON \`ratings\` (\`job_id\`)`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_77e54384258e12a34faa920196d\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_77e54384258e12a34faa920196d\``
    )
    await queryRunner.query(
      `DROP INDEX \`REL_77e54384258e12a34faa920196\` ON \`ratings\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP INDEX \`IDX_77e54384258e12a34faa920196\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_77e54384258e12a34faa920196d\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\` (\`job_id\`)`
    )
  }
}

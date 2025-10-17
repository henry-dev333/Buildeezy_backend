import { MigrationInterface, QueryRunner } from 'typeorm'

export class Renaming1725123385970 implements MigrationInterface {
  name = 'Renaming1725123385970'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_77e54384258e12a34faa920196\` ON \`ratings\``
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`IDX_77e54384258e12a34faa920196\` ON \`ratings\` (\`job_id\`)`
    )
  }
}

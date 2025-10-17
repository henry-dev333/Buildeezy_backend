import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateJobContractorsTable1747719550964
  implements MigrationInterface
{
  name = "CreateJobContractorsTable1747719550964";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create job_contractors table
    await queryRunner.query(`
        CREATE TABLE \`job_contractors\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`job_id\` CHAR(36) NOT NULL,
          \`contractor_id\` INT NOT NULL,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`UQ_job_contractor\` (\`job_id\`, \`contractor_id\`),
          KEY \`IDX_job_id\` (\`job_id\`),
          KEY \`IDX_contractor_id\` (\`contractor_id\`),
          CONSTRAINT \`FK_jobs_id\` FOREIGN KEY (\`job_id\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE,
          CONSTRAINT \`FK_contractors_id\` FOREIGN KEY (\`contractor_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE
        )
      `);

    // 2. Migrate existing contractor_id data from `jobs` table (if any)
    await queryRunner.query(`
        INSERT INTO \`job_contractors\` (\`job_id\`, \`contractor_id\`)
        SELECT \`id\`, \`contractor_id\`
        FROM \`jobs\`
        WHERE \`contractor_id\` IS NOT NULL
      `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`job_contractors\``);
  }
}

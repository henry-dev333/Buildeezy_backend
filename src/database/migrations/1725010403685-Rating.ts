import { MigrationInterface, QueryRunner } from 'typeorm'

export class Rating1725010403685 implements MigrationInterface {
  name = 'Rating1725010403685'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`ratings\` (\`id\` int NOT NULL AUTO_INCREMENT, \`job_completion_rating\` enum ('poor', 'fair', 'good', 'excellent') NOT NULL DEFAULT 'good', \`job_timeliness_rating\` enum ('poor', 'fair', 'good', 'excellent') NOT NULL DEFAULT 'good', \`service_feedback_positive\` text NULL, \`service_feedback_negative\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`author_id\` int NOT NULL, \`job_id\` varchar(255) NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_130658ef235354aaad126c093f7\` FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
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
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_130658ef235354aaad126c093f7\``
    )
    await queryRunner.query(`DROP TABLE \`ratings\``)
  }
}

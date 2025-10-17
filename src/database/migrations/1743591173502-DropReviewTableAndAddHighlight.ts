import { MigrationInterface, QueryRunner } from "typeorm";

export class DropReviewTableAndAddHighlight1743591173502 implements MigrationInterface {
  name = "DropReviewTableAndAddHighlight1743591173502";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the specific foreign key linking `review_ratings` to `reviews`
    await queryRunner.query(`ALTER TABLE \`review_ratings\` DROP FOREIGN KEY \`FK_7f8effa5b0fed4a1a0665b3033d\`;`);

    // Drop `review_ratings` table
    await queryRunner.query(`DROP TABLE IF EXISTS \`review_ratings\`;`);

    // Drop `reviews` table
    await queryRunner.query(`DROP TABLE IF EXISTS \`reviews\`;`);

    // Drop index on `past_clients`, if it exists
    await queryRunner.query(`DROP INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\`;`);

    // Add `highlight` column to the `ratings` table
    await queryRunner.query(`ALTER TABLE \`ratings\` ADD \`highlight\` tinyint NOT NULL DEFAULT 0;`);

    // Add `updated_at` column to the `ratings` table
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove `updated_at` column from `ratings` table
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`updated_at\`;`);

    // Remove `highlight` column from `ratings` table
    await queryRunner.query(`ALTER TABLE \`ratings\` DROP COLUMN \`highlight\`;`);

    // Recreate `reviews` table
    await queryRunner.query(`
      CREATE TABLE \`reviews\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`user_id\` int NOT NULL,
        \`reviewed_entity\` varchar(255) NOT NULL,
        \`country\` varchar(255) NULL,
        \`city\` varchar(255) NULL,
        \`start_date\` date NULL,
        \`end_date\` date NULL,
        \`project_cost\` varchar(255) NULL,
        \`project_description\` text NULL,
        \`positive_feedback\` text NULL,
        \`suggestions_for_improvement\` text NULL,
        \`highlight\` tinyint NOT NULL DEFAULT 0,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB;
    `);

    // Recreate `review_ratings` table
    await queryRunner.query(`
      CREATE TABLE \`review_ratings\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`review_id\` int NOT NULL,
        \`label\` varchar(255) NOT NULL,
        \`rate\` float NOT NULL,
        \`description\` text NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_7f8effa5b0fed4a1a0665b3033d\` FOREIGN KEY (\`review_id\`) REFERENCES \`reviews\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Recreate index on `past_clients`, if required
    await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_28c9afc7e121160f2a3c545b0d\` ON \`past_clients\`(\`job_id\`);`);
  }
}

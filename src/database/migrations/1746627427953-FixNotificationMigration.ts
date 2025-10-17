import { MigrationInterface, QueryRunner } from "typeorm";

export class FixNotificationMigration1746627427953
  implements MigrationInterface
{
  name = "FixNotificationMigration1746627427953";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE notifications RENAME COLUMN ratingId TO rating_id;
          `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE notifications RENAME COLUMN rating_id TO ratingId;
          `);
  }
}

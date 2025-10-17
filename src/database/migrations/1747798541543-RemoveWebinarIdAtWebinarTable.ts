import { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveWebinarIdAtWebinarTable1747798541543
  implements MigrationInterface
{
  name = "RemoveWebinarIdAtWebinarTable1747798541543";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` DROP COLUMN \`webinar_id\``
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`webinars\` ADD \`webinar_id\` varchar(255) NULL`
    );
  }
}

import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBuildeezyPointAtCatalogue1747991757375
  implements MigrationInterface
{
  name = "AddBuildeezyPointAtCatalogue1747991757375";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` ADD \`buildeezy_point\` int NOT NULL DEFAULT '0'`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`catalogue\` DROP COLUMN \`buildeezy_point\``
    );
  }
}

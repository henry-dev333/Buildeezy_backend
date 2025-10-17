import { MigrationInterface, QueryRunner } from 'typeorm'

export class MultipleUpload1724594178013 implements MigrationInterface {
  name = 'MultipleUpload1724594178013'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP COLUMN \`document\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD \`document\` json NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` DROP COLUMN \`document\``
    )
    await queryRunner.query(
      `ALTER TABLE \`past_clients\` ADD \`document\` varchar(255) NULL`
    )
  }
}

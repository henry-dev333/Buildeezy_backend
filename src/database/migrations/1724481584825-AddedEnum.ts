import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddedEnum1724481584825 implements MigrationInterface {
  name = 'AddedEnum1724481584825'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` CHANGE \`user_type\` \`user_type\` enum ('contractor', 'specialist', 'vendor', 'client', 'admin') NOT NULL DEFAULT 'client'`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` CHANGE \`user_type\` \`user_type\` enum ('contractor', 'specialist', 'vendor', 'client') NOT NULL DEFAULT 'client'`
    )
  }
}

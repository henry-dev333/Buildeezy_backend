import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdatedRating1740408725289 implements MigrationInterface {
  name = 'UpdatedRating1740408725289'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_f7eea1d7d409be42d1e428e2953\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` CHANGE \`client_id\` \`client_id\` int NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_f7eea1d7d409be42d1e428e2953\` FOREIGN KEY (\`client_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ratings\` DROP FOREIGN KEY \`FK_f7eea1d7d409be42d1e428e2953\``
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` CHANGE \`client_id\` \`client_id\` int NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`ratings\` ADD CONSTRAINT \`FK_f7eea1d7d409be42d1e428e2953\` FOREIGN KEY (\`client_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }
}

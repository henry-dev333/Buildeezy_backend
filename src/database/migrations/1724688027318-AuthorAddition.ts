import { MigrationInterface, QueryRunner } from 'typeorm'

export class AuthorAddition1724688027318 implements MigrationInterface {
  name = 'AuthorAddition1724688027318'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`author_id\` int NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD CONSTRAINT \`FK_d6e8b35a7bf8b05ca64f80750b2\` FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP FOREIGN KEY \`FK_d6e8b35a7bf8b05ca64f80750b2\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`author_id\``)
  }
}

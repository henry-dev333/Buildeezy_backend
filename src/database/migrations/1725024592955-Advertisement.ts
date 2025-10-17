import { MigrationInterface, QueryRunner } from 'typeorm'

export class Advertisement1725024592955 implements MigrationInterface {
  name = 'Advertisement1725024592955'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`advertisements\` (\`id\` varchar(36) NOT NULL, \`state\` enum ('active', 'expired') NOT NULL DEFAULT 'active', \`ad_type\` varchar(255) NULL, \`business_name\` varchar(255) NULL, \`headline\` text NULL, \`description\` text NULL, \`duration\` varchar(255) NULL, \`expire_at\` timestamp(3) NULL, \`audience\` json NULL, \`professional_type\` json NULL, \`documents\` json NULL, \`url\` varchar(255) NULL, \`logo\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`author_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` ADD CONSTRAINT \`FK_703e244bb62de2a93b2378640f0\` FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`advertisements\` DROP FOREIGN KEY \`FK_703e244bb62de2a93b2378640f0\``
    )
    await queryRunner.query(`DROP TABLE \`advertisements\``)
  }
}

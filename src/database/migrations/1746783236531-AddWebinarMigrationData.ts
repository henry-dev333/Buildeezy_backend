import { MigrationInterface, QueryRunner } from "typeorm";

export class AddWebinarMigrationData1746783236531
  implements MigrationInterface
{
  name = "AddWebinarMigrationData1746783236531";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`webinars\` (\`id\` varchar(36) NOT NULL, \`type\` varchar(255) NOT NULL, \`title\` varchar(255) NOT NULL, \`description\` varchar(255) NULL, \`start_date\` datetime NOT NULL, \`call_id\` varchar(255) NOT NULL, \`chat_id\` varchar(255) NOT NULL, \`media_file\` varchar(255) NULL, \`stream_data\` json NULL, \`stream_chat_data\` json NULL, \`user_id\` int NOT NULL, \`status\` varchar(255) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`webinars\``);
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm'

export class Notifications1725210480546 implements MigrationInterface {
  name = 'Notifications1725210480546'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`push_devices\` (\`id\` varchar(36) NOT NULL, \`created_at\` timestamp NULL, \`owner_id\` int NOT NULL, \`registration_token\` varchar(255) NOT NULL, INDEX \`IDX_c009f1b3b034131791575f5f0c\` (\`owner_id\`), UNIQUE INDEX \`IDX_d17821ce0cdc8382b6edcc9557\` (\`owner_id\`, \`registration_token\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
    await queryRunner.query(
      `CREATE TABLE \`notifications\` (\`id\` varchar(36) NOT NULL, \`type\` varchar(255) NOT NULL, \`recipient_id\` int NOT NULL, \`actor_id\` int NOT NULL, \`job_id\` varchar(255) NULL, \`bid_id\` varchar(255) NULL, \`read_at\` timestamp(3) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_aef1c7aef3725068e5540f8f00\` (\`type\`), INDEX \`IDX_5332a4daa46fd3f4e6625dd275\` (\`recipient_id\`), INDEX \`IDX_77ee7b06d6f802000c0846f3a5\` (\`created_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_77ee7b06d6f802000c0846f3a5\` ON \`notifications\``
    )
    await queryRunner.query(
      `DROP INDEX \`IDX_5332a4daa46fd3f4e6625dd275\` ON \`notifications\``
    )
    await queryRunner.query(
      `DROP INDEX \`IDX_aef1c7aef3725068e5540f8f00\` ON \`notifications\``
    )
    await queryRunner.query(`DROP TABLE \`notifications\``)
    await queryRunner.query(
      `DROP INDEX \`IDX_d17821ce0cdc8382b6edcc9557\` ON \`push_devices\``
    )
    await queryRunner.query(
      `DROP INDEX \`IDX_c009f1b3b034131791575f5f0c\` ON \`push_devices\``
    )
    await queryRunner.query(`DROP TABLE \`push_devices\``)
  }
}

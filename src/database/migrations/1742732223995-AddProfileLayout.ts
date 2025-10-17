import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProfileLayout1742732223995 implements MigrationInterface {
    name = 'AddProfileLayout1742732223995'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`profile_layouts\` (\`user_id\` int NOT NULL, \`banner\` text NULL, \`theme\` varchar(255) NULL, \`font\` varchar(255) NULL, PRIMARY KEY (\`user_id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`profile_layouts\` ADD CONSTRAINT \`FK_397b634484d4782dc53c424de96\` FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`profile_layouts\` DROP FOREIGN KEY \`FK_397b634484d4782dc53c424de96\``);
        await queryRunner.query(`DROP TABLE \`profile_layouts\``);
    }

}

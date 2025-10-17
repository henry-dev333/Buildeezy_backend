import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPhoneCodeToCountries1742578783605 implements MigrationInterface {
    name = 'AddPhoneCodeToCountries1742578783605'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`countries\` ADD \`phone_code\` varchar(10) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`countries\` DROP COLUMN \`phone_code\``);
    }

}

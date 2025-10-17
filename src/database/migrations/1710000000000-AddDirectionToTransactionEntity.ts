import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDirectionToTransactionEntity1710000000000 implements MigrationInterface {
    name = 'AddDirectionToTransactionEntity1710000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE `transactions` ADD `direction` varchar(255) DEFAULT \'credit\'');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
       await queryRunner.query('ALTER TABLE `transactions` DROP COLUMN `direction`');
    }
}

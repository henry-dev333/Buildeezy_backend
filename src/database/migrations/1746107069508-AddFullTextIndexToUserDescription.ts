import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFullTextIndexToUserDescription1746107069508 implements MigrationInterface {
    name = 'AddFullTextIndexToUserDescription1746107069508'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE user 
            ADD FULLTEXT INDEX IDX_user_description_fulltext (description)
        `);

    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE user 
            DROP INDEX IDX_user_description_fulltext
        `);

    }

}

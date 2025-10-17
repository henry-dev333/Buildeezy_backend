import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAdvertisementCommentsTable1746526360136 implements MigrationInterface {
    name = 'CreateAdvertisementCommentsTable1746526360136'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
          CREATE TABLE advertisement_comments (
            id VARCHAR(36) NOT NULL,
            advertisement_id VARCHAR(36) NOT NULL,
            user_id INT NOT NULL,
            comment TEXT NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            INDEX IDX_advertisement_id (advertisement_id),
            INDEX IDX_user_id (user_id),
            CONSTRAINT fk_advertisement_comment_advertisement FOREIGN KEY (advertisement_id) REFERENCES advertisements(id) ON DELETE CASCADE,
            CONSTRAINT fk_advertisement_comment_user FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
          ) ENGINE=InnoDB
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE advertisement_comments`);
    }

}

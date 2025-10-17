import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAdvertisementLike1746522917408 implements MigrationInterface {
    name = 'CreateAdvertisementLike1746522917408'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE advertisement_likes (
              id VARCHAR(36) NOT NULL,
              advertisement_id VARCHAR(36) NOT NULL,
              user_id INT NOT NULL,
              created_at TIMESTAMP NOT NULL DEFAULT NOW(),
              PRIMARY KEY (id),
              INDEX IDX_advertisement_id (advertisement_id),
              INDEX IDX_user_id (user_id),
              CONSTRAINT fk_advertisement FOREIGN KEY (advertisement_id) REFERENCES advertisements(id) ON DELETE CASCADE,
              CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
              CONSTRAINT uq_advertisement_like UNIQUE (advertisement_id, user_id)
            ) ENGINE=InnoDB
          `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE advertisement_likes`);
    }

}

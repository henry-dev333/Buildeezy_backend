import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAdvertisementViewsTable1746525813962 implements MigrationInterface {
    name = 'CreateAdvertisementViewsTable1746525813962'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE advertisement_views (
              id VARCHAR(36) NOT NULL,
              advertisement_id VARCHAR(36) NOT NULL,
              user_id INT NOT NULL,
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (id),
              INDEX IDX_advertisement_id (advertisement_id),
              INDEX IDX_user_id (user_id),
              CONSTRAINT fk_advertisement_view_advertisement FOREIGN KEY (advertisement_id) REFERENCES advertisements(id) ON DELETE CASCADE,
              CONSTRAINT fk_advertisement_view_user FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
            ) ENGINE=InnoDB
          `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE advertisement_views`);
    }

}

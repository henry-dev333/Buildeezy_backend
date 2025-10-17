import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCatalogueCartTable1733592000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS catalogue_cart (
        id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        catalogue_id CHAR(36) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        total DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS catalogue_cart;`);
  }
}

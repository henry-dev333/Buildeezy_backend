import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateContractorTempDataTable1746688858484
  implements MigrationInterface
{
  name = "CreateContractorTempDataTable1746688858484";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE contractor_temp_data (
              id INT NOT NULL AUTO_INCREMENT,
              first_name VARCHAR(255) NOT NULL,
              last_name VARCHAR(255) NOT NULL,
              email VARCHAR(255) NOT NULL,
              phone VARCHAR(255) NULL,
              city VARCHAR(255) NULL,
              country VARCHAR(255) NULL,
              invited_by_user_id INT NOT NULL,
              status VARCHAR(255) NOT NULL DEFAULT 'pending',
              token VARCHAR(255) NOT NULL,
              expires_at DATETIME NOT NULL,
              created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      
              PRIMARY KEY (id),
              UNIQUE INDEX IDX_contractor_temp_data_token (token),
              INDEX IDX_contractor_temp_data_invited_by_user_id (invited_by_user_id),
      
              CONSTRAINT fk_contractor_temp_data_user FOREIGN KEY (invited_by_user_id)
                REFERENCES user(id)
                ON DELETE CASCADE
            ) ENGINE=InnoDB
          `);

    // Add the new column
    await queryRunner.query(`
        ALTER TABLE user ADD COLUMN invited_by_user_id INT NULL
      `);

    // Add the foreign key constraint
    await queryRunner.query(`
        ALTER TABLE user
        ADD CONSTRAINT FK_user_invited_by
        FOREIGN KEY (invited_by_user_id) REFERENCES user(id)
        ON DELETE SET NULL
      `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS contractor_temp_data`);

    // Drop the foreign key constraint
    await queryRunner.query(`
        ALTER TABLE user
        DROP FOREIGN KEY FK_user_invited_by
      `);

    // Remove the column
    await queryRunner.query(`
        ALTER TABLE user DROP COLUMN invited_by_user_id
      `);
  }
}

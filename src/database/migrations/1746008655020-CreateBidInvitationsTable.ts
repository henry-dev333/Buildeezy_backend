import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBidInvitationsTable1746008655020
  implements MigrationInterface
{
  name = "CreateBidInvitationsTable1746008655020";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE bid_invitations (
              id VARCHAR(36) NOT NULL,
              job_id VARCHAR(36) NOT NULL,
              invited_user_id INT NOT NULL,
              status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
              created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              expires_at TIMESTAMP NOT NULL,
              PRIMARY KEY (id),
              INDEX IDX_job_id (job_id),
              INDEX IDX_invited_user_id (invited_user_id),
              INDEX IDX_status (status),
              INDEX IDX_expires_at (expires_at),
              CONSTRAINT FK_job_id FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
              CONSTRAINT FK_invited_user_id FOREIGN KEY (invited_user_id) REFERENCES user(id) ON DELETE CASCADE
            ) ENGINE=InnoDB
          `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE bid_invitations`);
  }
}

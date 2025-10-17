import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCatalogueOrderTable1759734564267 implements MigrationInterface {
    name = 'CreateCatalogueOrderTable1759734564267'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
    CREATE TABLE IF NOT EXISTS \`catalogue_orders\` (
        \`id\` varchar(36) NOT NULL PRIMARY KEY,
        \`user_id\` varchar(36) NOT NULL,
        \`catalogue_id\` varchar(36) NOT NULL,
        \`status\` enum('pending', 'confirmed', 'cancelled', 'delivered') NOT NULL DEFAULT 'pending',
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON DELETE CASCADE,
        FOREIGN KEY (\`catalogue_id\`) REFERENCES \`catalogues\`(\`id\`) ON DELETE CASCADE
    )
`);

    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE \`catalogue_orders\``);
    }
}

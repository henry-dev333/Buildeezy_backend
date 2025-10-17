import { MigrationInterface, QueryRunner } from 'typeorm'

export class JobSchema1724687276225 implements MigrationInterface {
  name = 'JobSchema1724687276225'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`jobs\` (\`id\` varchar(36) NOT NULL, \`title\` text NULL, \`address\` text NULL, \`country\` text NULL, \`city\` text NULL, \`start_time_preference\` varchar(255) NULL, \`ceiling_height\` varchar(255) NULL, \`area_affected\` varchar(255) NULL, \`number_of_rooms\` int NULL, \`material_supply\` varchar(255) NULL, \`fixtures_installation\` varchar(255) NULL, \`new_construction\` tinyint NOT NULL, \`ladder_supply\` varchar(255) NULL, \`site_preparation_required\` tinyint NOT NULL, \`surface_type\` varchar(255) NULL, \`comments\` text NULL, \`documents\` json NULL, \`plot_size\` varchar(255) NULL, \`other_expert\` varchar(255) NULL, \`project_manager_required\` tinyint NOT NULL, \`block_size\` varchar(255) NULL, \`wall_condition\` varchar(255) NULL, \`paint_supply\` varchar(255) NULL, \`roof_painting\` varchar(255) NULL, \`exterior_painting\` varchar(255) NULL, \`fixture_type\` varchar(255) NULL, \`problem_type\` varchar(255) NULL, \`fixture_supply\` varchar(255) NULL, \`fixture_installation\` varchar(255) NULL, \`tile_location\` varchar(255) NULL, \`area_condition\` varchar(255) NULL, \`landscaping_type\` varchar(255) NULL, \`window_types\` varchar(255) NULL, \`number_of_windows\` int NULL, \`material_type\` varchar(255) NULL, \`color\` varchar(255) NULL, \`number_of_materials\` int NULL, \`material_removal\` varchar(255) NULL, \`material_condition\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`jobs\``)
  }
}

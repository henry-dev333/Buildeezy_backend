import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdatedJobsSchema1724937455350 implements MigrationInterface {
  name = 'UpdatedJobsSchema1724937455350'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`ceiling_height\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`area_affected\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`number_of_rooms\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`material_supply\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`fixtures_installation\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`ladder_supply\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`site_preparation_required\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`surface_type\``)
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`plot_size\``)
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`other_expert\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`project_manager_required\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`block_size\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`wall_condition\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`paint_supply\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`exterior_painting\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`fixture_type\``)
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`problem_type\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`fixture_supply\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`fixture_installation\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`tile_location\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`area_condition\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`landscaping_type\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`window_types\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`number_of_windows\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`material_type\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`color\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`number_of_materials\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`material_removal\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`material_condition\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`jobs_to_be_done\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`other_jobs_to_be_done\` text NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`specify_details\` json NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`other_specify_details\` text NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`rooms_affected\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`units\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`other_units_details\` text NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`area_size\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`area_location\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`estimated_items\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`new_construction\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`new_construction\` varchar(255) NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`new_construction\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`new_construction\` tinyint NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`estimated_items\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`area_location\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`area_size\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`other_units_details\``
    )
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP COLUMN \`units\``)
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`rooms_affected\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`other_specify_details\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`specify_details\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`other_jobs_to_be_done\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` DROP COLUMN \`jobs_to_be_done\``
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`material_condition\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`material_removal\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`number_of_materials\` int NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`color\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`material_type\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`number_of_windows\` int NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`window_types\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`landscaping_type\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`area_condition\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`tile_location\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`fixture_installation\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`fixture_supply\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`problem_type\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`fixture_type\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`exterior_painting\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`paint_supply\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`wall_condition\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`block_size\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`project_manager_required\` tinyint NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`other_expert\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`plot_size\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`surface_type\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`site_preparation_required\` tinyint NOT NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`ladder_supply\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`fixtures_installation\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`material_supply\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`number_of_rooms\` int NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`area_affected\` varchar(255) NULL`
    )
    await queryRunner.query(
      `ALTER TABLE \`jobs\` ADD \`ceiling_height\` varchar(255) NULL`
    )
  }
}

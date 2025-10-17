import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from 'typeorm';
import { PortfolioProject } from './PortfolioProject';

@Entity()
export class PortfolioFile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  url: string;

  @Column()
  type: string;

  @Column('float')
  size: number;

  @ManyToOne(() => PortfolioProject, (project) => project.files, { onDelete: 'CASCADE' })
  project: PortfolioProject;
}

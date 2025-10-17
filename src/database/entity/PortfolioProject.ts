import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    ManyToOne,
    OneToMany,
    CreateDateColumn,
    UpdateDateColumn,
    JoinColumn,
  } from 'typeorm';
import { User } from './User';
import { PortfolioFile } from './PortfolioFile';
import { Job } from './Job';

interface ThumbnailData {
    url: string;
    type: string;
    size: number;
    dimensions: {
      width: number;
      height: number;
    };
  }
  
  @Entity()
  export class PortfolioProject {
    @PrimaryGeneratedColumn()
    id: number;
  
    @ManyToOne(() => User, (user) => user.portfolioProjects, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;
  
    @Column()
    title: string;
  
    @Column()
    role: string;
  
    @Column('text')
    project_description: string;
    
    @Column('json')
    skills: string[];
  
    @ManyToOne(() => Job, (job) => job.portfolioProjects, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'job_id' })
    jobLink: Job | null;
  
    @Column('json', { nullable: true })
    thumbnail: ThumbnailData | null;
  
    @Column({ nullable: true })
    category: string;
  
    @Column()
    status: string;
  
    @OneToMany(() => PortfolioFile, (file) => file.project, { cascade: true })
    files: PortfolioFile[];
  
    @CreateDateColumn()
    createdAt: Date;
  
    @UpdateDateColumn()
    updatedAt: Date;
  }
  
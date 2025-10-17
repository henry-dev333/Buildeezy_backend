import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Job } from './Job'

@Entity({ name: 'documents' })
export class Documents {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  key: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  fileType: string;

  @Column({ type: 'bigint', nullable: true })
  fileSize: number;

  @Column({ type: 'int' })
  authorId: number; 

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @ManyToOne(() => Job, { onDelete: "CASCADE" }) // Unidirectional relationship with Job
  job: Job;

  @Column({ type: "uuid" }) // Foreign key to jobs(id)
  jobId: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  fileName: string;

}
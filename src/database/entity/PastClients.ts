import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './User';
import { Job } from './Job';

@Entity()
export class PastClients {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column({ nullable: true })
  name: string | null;

  @Column({ nullable: true })
  email: string | null;

  @Column({ nullable: true })
  phoneNumber: string | null;

  @Column({ type: 'json', nullable: true })
  document: string[] | null;

  @ManyToOne((_type) => User, (user) => user.pastClients, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToOne(() => Job, (job) => job.pastClient, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_id' })
  job: Job | null;

  @Column({ nullable: true })
  title: string | null;

  @Column({ nullable: true, type: 'text' })
  description: string | null;

  @Column({ nullable: true })
  startDate: string | null;

  @Column({ nullable: true })
  endDate: string | null;

  @Column({ nullable: true, type: 'float', default: 0 })
  rating: number | null;

  @Column({ nullable: true, type: 'text' })
  review: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

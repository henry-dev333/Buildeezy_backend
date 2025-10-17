import {
    Entity,
    Column,
    ManyToOne,
    PrimaryGeneratedColumn,
    JoinColumn,
  } from 'typeorm';
  import { User } from './User';
  
  @Entity('profile_faqs')
  export class ProfileFaq {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column()
    userId: number;
  
    @ManyToOne(() => User, (user) => user.profileFaqs, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;
  
    @Column({ type: 'text' })
    question: string;
  
    @Column({ type: 'text' })
    answer: string;
  
    @Column({ type: 'int' })
    displayOrder: number;
  }
  
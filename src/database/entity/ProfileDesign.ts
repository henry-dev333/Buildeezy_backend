import {
    Entity,
    Column,
    OneToOne,
    PrimaryColumn,
    JoinColumn,
  } from 'typeorm';
  import { User } from './User';
  
  @Entity('profile_designs')
  export class ProfileDesign {
    @PrimaryColumn()
    userId: number;
  
    @OneToOne(() => User, (user) => user.profileDesign, {
      onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'user_id' })
    user: User;
  
    @Column({ type: 'text', nullable: true })
    layoutBanner: string;
  
    @Column({ type: 'varchar', length: 255, nullable: true })
    layoutTheme: string;
  
    @Column({ type: 'varchar', length: 255, nullable: true })
    layoutFont: string;
    
    @Column({ type: 'text', nullable: true })
    contentSlogan: string;
  
    @Column({ type: 'text', nullable: true })
    contentIntroVideo: string;
  
    @Column({ type: 'text', nullable: true })
    engagementHighlightReview: string;
  
    @Column({ type: 'text', nullable: true })
    engagementCTA: string;
  
    @Column({ type: 'text', nullable: true })
    interactiveApproach: string;
  }  
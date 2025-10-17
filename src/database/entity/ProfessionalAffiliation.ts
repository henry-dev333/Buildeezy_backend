import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
  } from 'typeorm';
  import { ContractorAdditionalInfo } from './ContractorAdditionalInfo';
  import { SpecialistAdditionalInfo } from './SpecialistAdditionalInfo';
  
  @Entity()
  export class ProfessionalAffiliation {
    @PrimaryGeneratedColumn()
    id: number;
  
    /** Relationship with ContractorAdditionalInfo (Nullable) */
    @ManyToOne(
      () => ContractorAdditionalInfo,
      (contractor) => contractor.professionalAffiliations,
      { nullable: true, onDelete: 'CASCADE' }
    )
    @JoinColumn({ name: 'contractor_additional_info_id' })
    contractorAdditionalInfo: ContractorAdditionalInfo | null;
  
    /** Relationship with SpecialistAdditionalInfo (Nullable) */
    @ManyToOne(
      () => SpecialistAdditionalInfo,
      (specialist) => specialist.professionalAffiliations,
      { nullable: true, onDelete: 'CASCADE' }
    )
    @JoinColumn({ name: 'specialist_additional_info_id' })
    specialistAdditionalInfo: SpecialistAdditionalInfo | null;
  
    @Column({ nullable: true })
    title: string | null;
  
    @Column({ nullable: true })
    memberSince: string | null;
  
    @Column({ nullable: true })
    licenceNumber: string | null;
  
    @Column('text', { nullable: true })
    description: string | null;
  
    @Column({ nullable: true })
    displayOrder: number | null;
  
    @CreateDateColumn()
    createdAt: Date;
  
    @UpdateDateColumn()
    updatedAt: Date;
  }
  
import {
  Entity,
  Column,
  OneToOne,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryColumn,
  JoinColumn,
  OneToMany,
} from 'typeorm'
import { User } from './User'
import { ProfessionalAffiliation } from './ProfessionalAffiliation'

@Entity()
export class SpecialistAdditionalInfo {
  @PrimaryColumn()
  userId: number

  @OneToOne(() => User, (user) => user.specialistAdditionalInfo, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User

  @Column({ nullable: true })
  category: string | null

  @Column({ nullable: true })
  experienceLevel: string | null

  @Column({ nullable: true })
  verificationType: string | null

  @Column({ nullable: true })
  verificationDoc: string | null

  @Column({ type: 'json', nullable: true })
  contactType: string[]

  @Column({ type: 'json', nullable: true })
  preferContactedTime: string[]

  @Column({ type: 'json', nullable: true })
  currency: string[]
  
  @OneToMany(
    () => ProfessionalAffiliation,
    (affiliation) => affiliation.specialistAdditionalInfo,
    { cascade: true }
  )
  professionalAffiliations: ProfessionalAffiliation[];

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}

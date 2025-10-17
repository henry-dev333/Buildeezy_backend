import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'

export { PushDevice }

@Unique(['ownerId', 'registrationToken'])
@Entity()
class PushDevice {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @CreateDateColumn()
  createdAt: Date

  @Index()
  @Column({ type: 'int' })
  ownerId: number

  @Column({ type: 'varchar' })
  registrationToken: string
}

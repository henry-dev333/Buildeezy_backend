import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { User } from './User'

@Entity()
export class City {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  name: string

  @Column()
  stateCode: string

  @Column()
  countryCode: string

  @Column()
  latitude: string

  @Column()
  longitude: string

  @OneToMany(() => User, (user) => user.city, { cascade: true })
  users: User[];

}

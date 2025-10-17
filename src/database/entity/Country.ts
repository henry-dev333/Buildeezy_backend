import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { User } from './User';
import { Transaction } from './Transaction';

@Entity()
export class Country {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  name: string

  @Column()
  isoCode: string
  
  @Column({ type: 'varchar', length: 10, nullable: true })
  phoneCode: string;

  @Column()
  flag: string

  @Column()
  currency: string

  @Column()
  latitude: string

  @Column()
  longitude: string

  @Column({ type: 'json' })
  timezones:
    | {
        zoneName: string
        gmtOffset: number
        gmtOffsetName: string
        abbreviation: string
        tzName: string
      }[]
    | null

  @OneToMany(() => User, (user) => user.country, { cascade: true })
  users: User[];

  /** Inverse relationship with Transaction */
  @OneToMany(() => Transaction, (transaction) => transaction.country)
  transactions: Transaction[];
}

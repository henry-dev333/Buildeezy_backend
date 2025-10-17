import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from "typeorm";
import { User } from "./User";

@Entity("message_channels")
export class MessageChannels {
    @PrimaryGeneratedColumn()
    channel_id: number;

    @ManyToOne(() => User, (user) => user.messageChannels, {
    onDelete: 'NO ACTION',
    })
    @JoinColumn({ name: 'user1_id' })
    user1Id: User;

    @ManyToOne(() => User, (user) => user.messageChannels, {
    onDelete: 'NO ACTION',
    })
    @JoinColumn({ name: 'user2_id' })
    user2Id: User;

    @Column({ name: "channel_name" })
    channelName: string;
}
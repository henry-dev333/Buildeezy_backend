import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Column,
} from "typeorm";
import { Job } from "./Job";
import { User } from "./User";

@Entity("job_contractors")
@Unique(["job", "contractor"]) // prevent duplicates
export class JobContractor {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Job, (job) => job.jobContractors, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job: Job;

  @Column()
  contractorId: number;

  @ManyToOne(() => User, (user) => user.contractorJobs, { onDelete: "CASCADE" })
  @JoinColumn({ name: "contractor_id" })
  contractor: User;
}

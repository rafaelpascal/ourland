import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('registrations')
export class Registration {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  firstName!: string;

  @Column({ length: 100 })
  lastName!: string;

  @Column({ length: 50 })
  nyscCertNo!: string;

  @Column({ length: 50 })
  votersCardNo!: string;

  @Column({ length: 30 })
  stateOfResidence!: string;

  @Column({ length: 254 })
  email!: string;

  @Column({ length: 14 })
  whatsapp!: string;

  @Column({ length: 20, default: 'pending' })
  status!: 'pending' | 'reviewed' | 'resolved';

  @Column({ type: 'text', default: '' })
  notes!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}

import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('contact_messages')
export class ContactMessage {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  fname!: string;

  @Column({ length: 100 })
  lname!: string;

  @Column({ length: 254 })
  email!: string;

  @Column({ length: 30, default: '' })
  phone!: string;

  @Column({ length: 50 })
  subject!: string;

  @Column({ type: 'text' })
  message!: string;

  @Column({ length: 20, default: 'pending' })
  status!: 'pending' | 'reviewed' | 'resolved';

  @Column({ type: 'text', default: '' })
  notes!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}

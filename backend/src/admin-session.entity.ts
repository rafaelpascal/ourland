import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('admin_sessions')
export class AdminSession {
  @PrimaryColumn('uuid')
  id!: string;

  @Column('uuid')
  adminId!: string;

  @Column({ unique: true, length: 64 })
  tokenHash!: string;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}

import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('admins')
export class Admin {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 254 })
  email!: string;

  @Column({ length: 256 })
  passwordHash!: string;

  @Column({ length: 64 })
  passwordSalt!: string;

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}

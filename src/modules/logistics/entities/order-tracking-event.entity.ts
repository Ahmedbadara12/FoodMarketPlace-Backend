import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from '../../orders/entities/order.entity';
import { User } from '../../users/entities/user.entity';

export enum OrderTrackingStatus {
  RESERVED = 'reserved',
  PAYMENT_CONFIRMED = 'payment_confirmed',
  PREPARING = 'preparing',
  READY_FOR_PICKUP = 'ready_for_pickup',
  CUSTOMER_ARRIVING = 'customer_arriving',
  PICKED_UP = 'picked_up',
  CANCELLED = 'cancelled',
  DELAYED = 'delayed',
}

@Entity({ name: 'order_tracking_events' })
@Index('idx_order_tracking_events_order_created_at', ['orderId', 'createdAt'])
@Index('idx_order_tracking_events_status_created_at', ['status', 'createdAt'])
export class OrderTrackingEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  orderId!: string;

  @ManyToOne(() => Order, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order!: Order;

  @Column({
    type: 'enum',
    enum: OrderTrackingStatus,
  })
  status!: OrderTrackingStatus;

  @Column({ type: 'uuid', nullable: true })
  actorUserId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actorUserId' })
  actor!: User | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  message!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  estimatedReadyAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}

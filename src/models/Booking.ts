import {
  DataTypes,
  Model,
  Optional,
  BelongsToGetAssociationMixin,
} from 'sequelize';
import sequelize from '../config/database';
import { Salon } from './Salon';
import { Customer } from './Customer';
import { Service } from './Service';
import { Staff } from './Staff';

export type BookingStatus = 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';

// 1. Booking Attributes Interface
export interface BookingAttributes {
  id: number;
  salon_id: number;
  customer_id: number;
  service_id: number;
  staff_id: number | null;
  booking_date: string; // YYYY-MM-DD
  start_time: string;   // HH:MM:SS
  end_time: string;     // HH:MM:SS
  status: BookingStatus;
  customer_note: string | null;
  rejection_reason: string | null;
  created_at?: Date;
  updated_at?: Date;
}

// 2. Booking Creation Attributes
export interface BookingCreationAttributes
  extends Optional<
    BookingAttributes,
    'id' | 'staff_id' | 'status' | 'customer_note' | 'rejection_reason' | 'created_at' | 'updated_at'
  > { }

// 3. Booking Model Class
export class Booking
  extends Model<BookingAttributes, BookingCreationAttributes>
  implements BookingAttributes {
  declare id: number;
  declare salon_id: number;
  declare customer_id: number;
  declare service_id: number;
  declare staff_id: number | null;
  declare booking_date: string;
  declare start_time: string;
  declare end_time: string;
  declare status: BookingStatus;
  declare customer_note: string | null;
  declare rejection_reason: string | null;

  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  // Association mixins
  declare getCustomer: BelongsToGetAssociationMixin<Customer>;
  declare getService: BelongsToGetAssociationMixin<Service>;
  declare getStaff: BelongsToGetAssociationMixin<Staff>;

  // Eager-loaded association properties
  declare readonly salon?: Salon;
  declare readonly customer?: Customer;
  declare readonly service?: Service;
  declare readonly staff?: Staff;
}

Booking.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for booking transaction',
    },
    salon_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'salons',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
      comment: 'Foreign key referencing salon where booking is scheduled',
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT', // Prevent accidental cascade deletion of financial and booking history
      comment: 'Foreign key referencing customer who booked',
    },
    service_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'services',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
      comment: 'Foreign key referencing service requested',
    },
    staff_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      references: {
        model: 'staffs',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL', // If staff is removed, booking record remains intact
      comment: 'Foreign key referencing assigned staff member',
    },
    booking_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: 'Booking date must be a valid date in YYYY-MM-DD format', args: true },
      },
      comment: 'Scheduled appointment calendar date',
    },
    start_time: {
      type: DataTypes.TIME,
      allowNull: false,
      comment: 'Scheduled appointment start time (HH:MM:SS)',
    },
    end_time: {
      type: DataTypes.TIME,
      allowNull: false,
      comment: 'Scheduled appointment conclusion time (HH:MM:SS)',
    },
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'completed', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
      comment: 'Lifecycle state of the booking',
    },
    customer_note: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: 'Special instructions or preferences provided by the customer',
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: 'Administrative justification if booking was rejected',
    },
  },
  {
    sequelize,
    tableName: 'bookings',
    modelName: 'Booking',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        name: 'idx_bookings_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_bookings_salon_date_status',
        fields: ['salon_id', 'booking_date', 'status'],
      },
      {
        name: 'idx_bookings_customer_id',
        fields: ['customer_id'],
      },
      {
        name: 'idx_bookings_service_id',
        fields: ['service_id'],
      },
      {
        name: 'idx_bookings_staff_id',
        fields: ['staff_id'],
      },
      {
        name: 'idx_bookings_status',
        fields: ['status'],
      },
      // Composite index for fast calendar queries and status breakdowns
      {
        name: 'idx_bookings_date_status',
        fields: ['booking_date', 'status'],
      },
      // Composite index for checking staff schedule conflicts
      {
        name: 'idx_bookings_staff_date',
        fields: ['staff_id', 'booking_date'],
      },
    ],
  }
);

export default Booking;


import {
  DataTypes,
  Model,
  Optional,
  HasManyGetAssociationsMixin,
  HasManyAddAssociationMixin,
  HasManyHasAssociationMixin,
  HasManyCountAssociationsMixin,
} from 'sequelize';
import sequelize from '../config/database';

// 1. Staff Attributes Interface
export interface StaffAttributes {
  id: number;
  salon_id: number;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}

// 2. Staff Creation Attributes
export interface StaffCreationAttributes
  extends Optional<StaffAttributes, 'id' | 'is_active' | 'created_at' | 'updated_at'> {}

// 3. Staff Model Class
export class Staff
  extends Model<StaffAttributes, StaffCreationAttributes>
  implements StaffAttributes
{
  declare id: number;
  declare salon_id: number;
  declare name: string;
  declare email: string;
  declare phone: string;
  declare specialization: string;
  declare is_active: boolean;

  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  // Association mixins
  declare getBookings: HasManyGetAssociationsMixin<any>;
  declare addBooking: HasManyAddAssociationMixin<any, number>;
  declare hasBooking: HasManyHasAssociationMixin<any, number>;
  declare countBookings: HasManyCountAssociationsMixin;
}

Staff.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for service staff',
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
      comment: 'Foreign key referencing salon this staff member belongs to',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Staff name is required' },
        len: { args: [2, 100], msg: 'Staff name must be between 2 and 100 characters' },
      },
      comment: 'Full name of the service staff member',
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: {
        name: 'idx_staff_email_unique',
        msg: 'Staff email is already registered',
      },
      validate: {
        isEmail: { msg: 'Invalid email address format' },
        notEmpty: { msg: 'Staff email is required' },
      },
      set(value: string) {
        this.setDataValue('email', value.trim().toLowerCase());
      },
      comment: 'Unique email address of the staff member',
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Phone number is required' },
        len: { args: [7, 20], msg: 'Phone number must be between 7 and 20 digits' },
      },
      comment: 'Direct contact phone number of the staff member',
    },
    specialization: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Specialization is required' },
      },
      comment: 'Primary skill or domain specialization (e.g. Plumbing, AC Repair, Facial)',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Availability flag indicating if staff can receive new booking assignments',
    },
  },
  {
    sequelize,
    tableName: 'staffs',
    modelName: 'Staff',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        name: 'idx_staff_email_unique',
        fields: ['email'],
      },
      {
        name: 'idx_staff_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_staff_salon_active',
        fields: ['salon_id', 'is_active'],
      },
      {
        name: 'idx_staff_phone',
        fields: ['phone'],
      },
      {
        name: 'idx_staff_is_active',
        fields: ['is_active'],
      },
      {
        name: 'idx_staff_specialization',
        fields: ['specialization'],
      },
    ],
  }
);

export default Staff;


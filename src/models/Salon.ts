import crypto from 'crypto';
import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

export type SalonStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type SubscriptionPlan = 'free_trial' | 'basic' | 'premium' | 'enterprise';
export type SubscriptionStatus = 'trialing' | 'active' | 'inactive' | 'expired' | 'cancelled';

export interface SalonAttributes {
  id: number;
  salon_code: string;
  salon_name: string;
  salon_slug: string;
  owner_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  logo: string | null;
  description: string | null;
  status: SalonStatus;
  rejection_reason: string | null;
  is_active: boolean;
  subscription_plan: SubscriptionPlan;
  subscription_status: SubscriptionStatus;
  subscription_start_date: Date | null;
  subscription_end_date: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface SalonCreationAttributes
  extends Optional<
    SalonAttributes,
    | 'id'
    | 'salon_code'
    | 'salon_slug'
    | 'logo'
    | 'description'
    | 'status'
    | 'rejection_reason'
    | 'is_active'
    | 'subscription_plan'
    | 'subscription_status'
    | 'subscription_start_date'
    | 'subscription_end_date'
    | 'created_at'
    | 'updated_at'
  > {}

export function formatSalonCode(id: number): string {
  return `SALON${String(id).padStart(3, '0')}`;
}

export function slugifySalonName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `salon-${crypto.randomBytes(3).toString('hex')}`;
}

export class Salon
  extends Model<SalonAttributes, SalonCreationAttributes>
  implements SalonAttributes
{
  declare id: number;
  declare salon_code: string;
  declare salon_name: string;
  declare salon_slug: string;
  declare owner_name: string;
  declare email: string;
  declare phone: string;
  declare address: string;
  declare city: string;
  declare state: string;
  declare pincode: string;
  declare logo: string | null;
  declare description: string | null;
  declare status: SalonStatus;
  declare rejection_reason: string | null;
  declare is_active: boolean;
  declare subscription_plan: SubscriptionPlan;
  declare subscription_status: SubscriptionStatus;
  declare subscription_start_date: Date | null;
  declare subscription_end_date: Date | null;

  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  public isOperational(): boolean {
    return this.status === 'approved' && this.is_active === true;
  }
}

Salon.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    salon_code: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: {
        name: 'idx_salons_code_unique',
        msg: 'Salon code must be unique',
      },
    },
    salon_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Salon name is required' },
        len: { args: [2, 150], msg: 'Salon name must be between 2 and 150 characters' },
      },
    },
    salon_slug: {
      type: DataTypes.STRING(180),
      allowNull: false,
      unique: {
        name: 'idx_salons_slug_unique',
        msg: 'Salon slug must be unique',
      },
      set(value: string) {
        this.setDataValue('salon_slug', value.trim().toLowerCase());
      },
    },
    owner_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Owner name is required' },
        len: { args: [2, 100], msg: 'Owner name must be between 2 and 100 characters' },
      },
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: {
        name: 'idx_salons_email_unique',
        msg: 'Salon email is already registered',
      },
      validate: {
        isEmail: { msg: 'Invalid salon email address format' },
        notEmpty: { msg: 'Salon email is required' },
      },
      set(value: string) {
        this.setDataValue('email', value.trim().toLowerCase());
      },
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Salon phone number is required' },
        len: { args: [7, 20], msg: 'Phone number must be between 7 and 20 characters' },
      },
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Salon address is required' },
      },
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'City is required' },
      },
    },
    state: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'State is required' },
      },
    },
    pincode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Pincode is required' },
      },
    },
    logo: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: null,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected', 'suspended'),
      allowNull: false,
      defaultValue: 'pending',
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    subscription_plan: {
      type: DataTypes.ENUM('free_trial', 'basic', 'premium', 'enterprise'),
      allowNull: false,
      defaultValue: 'free_trial',
    },
    subscription_status: {
      type: DataTypes.ENUM('trialing', 'active', 'inactive', 'expired', 'cancelled'),
      allowNull: false,
      defaultValue: 'trialing',
    },
    subscription_start_date: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    subscription_end_date: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    sequelize,
    tableName: 'salons',
    modelName: 'Salon',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { unique: true, name: 'idx_salons_code_unique', fields: ['salon_code'] },
      { unique: true, name: 'idx_salons_slug_unique', fields: ['salon_slug'] },
      { unique: true, name: 'idx_salons_email_unique', fields: ['email'] },
      { name: 'idx_salons_status', fields: ['status'] },
      { name: 'idx_salons_is_active', fields: ['is_active'] },
      { name: 'idx_salons_city', fields: ['city'] },
      { name: 'idx_salons_subscription_plan', fields: ['subscription_plan'] },
    ],
    hooks: {
      beforeValidate: (salon: Salon) => {
        if (!salon.salon_code) {
          salon.salon_code = `TMP-${crypto.randomBytes(6).toString('hex')}`;
        }
        if (!salon.salon_slug && salon.salon_name) {
          salon.salon_slug = slugifySalonName(salon.salon_name);
        }
      },
      afterCreate: async (salon: Salon, options) => {
        if (salon.salon_code.startsWith('TMP-')) {
          const generatedCode = formatSalonCode(salon.id);
          await salon.update(
            { salon_code: generatedCode },
            { transaction: options.transaction, hooks: false }
          );
          salon.salon_code = generatedCode;
        }
      },
    },
  }
);

export default Salon;

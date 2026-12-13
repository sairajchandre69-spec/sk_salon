import {
  DataTypes,
  Model,
  Optional,
  HasManyGetAssociationsMixin,
  HasManyAddAssociationMixin,
  HasManyHasAssociationMixin,
  HasManyCountAssociationsMixin,
  HasManyCreateAssociationMixin,
} from 'sequelize';
import sequelize from '../config/database';
import { PasswordUtil } from '../utils/password';

// 1. Interface for all Customer attributes
export interface CustomerAttributes {
  id: number;
  salon_id: number | null;
  name: string;
  email: string;
  phone: string;
  password?: string;
  profile_image: string | null;
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}

// 2. Interface for Customer creation attributes (optional fields on insert)
export interface CustomerCreationAttributes
  extends Optional<
    CustomerAttributes,
    'id' | 'salon_id' | 'profile_image' | 'is_active' | 'created_at' | 'updated_at'
  > {}

// 3. Customer Sequelize Model class
export class Customer
  extends Model<CustomerAttributes, CustomerCreationAttributes>
  implements CustomerAttributes
{
  declare id: number;
  declare salon_id: number | null;
  declare name: string;
  declare email: string;
  declare phone: string;
  declare password: string;
  declare profile_image: string | null;
  declare is_active: boolean;

  // Timestamps
  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  // Dynamic Association Mixins (Typed placeholders for Sequelize associations)
  declare getBookings: HasManyGetAssociationsMixin<any>;
  declare addBooking: HasManyAddAssociationMixin<any, number>;
  declare hasBooking: HasManyHasAssociationMixin<any, number>;
  declare countBookings: HasManyCountAssociationsMixin;
  declare createBooking: HasManyCreateAssociationMixin<any>;

  declare getWishlists: HasManyGetAssociationsMixin<any>;
  declare countWishlists: HasManyCountAssociationsMixin;

  /**
   * Compares a candidate plain-text password with this customer's hashed password.
   */
  public async comparePassword(candidatePassword: string): Promise<boolean> {
    if (!this.password) return false;
    if (!PasswordUtil.isBcryptHash(this.password)) {
      return PasswordUtil.safePlaintextCompare(candidatePassword, this.password);
    }
    return PasswordUtil.compare(candidatePassword, this.password);
  }

  /**
   * Override default toJSON to ensure the password field is never exposed in API responses.
   */
  public toJSON(): Record<string, unknown> {
    const values = { ...this.get() } as Record<string, unknown>;
    delete values.password;
    return values;
  }
}

// 4. Initialize Customer model with schema attributes and InnoDB table configuration
Customer.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for customer',
    },
    salon_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      references: {
        model: 'salons',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      comment: 'Primary/preferred salon ID for customer',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Customer name is required' },
        len: { args: [2, 100], msg: 'Name must be between 2 and 100 characters' },
      },
      comment: 'Full name of the customer',
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: {
        name: 'idx_customers_email_unique',
        msg: 'Email address is already registered',
      },
      validate: {
        isEmail: { msg: 'Invalid email address format' },
        notEmpty: { msg: 'Email is required' },
      },
      set(value: string) {
        // Enforce lowercase email normalization
        this.setDataValue('email', value.trim().toLowerCase());
      },
      comment: 'Unique email address for authentication',
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Phone number is required' },
        len: { args: [7, 20], msg: 'Phone number must be between 7 and 20 digits' },
      },
      comment: 'Customer contact phone number',
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Password is required' },
        len: { args: [6, 255], msg: 'Password must be at least 6 characters' },
      },
      comment: 'Bcrypt hashed password string',
    },
    profile_image: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: null,
      comment: 'URL or storage path of profile picture',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Flag indicating if customer account is active',
    },
  },
  {
    sequelize,
    tableName: 'customers',
    modelName: 'Customer',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        name: 'idx_customers_email_unique',
        fields: ['email'],
      },
      {
        name: 'idx_customers_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_customers_phone',
        fields: ['phone'],
      },
      {
        name: 'idx_customers_is_active',
        fields: ['is_active'],
      },
    ],
    hooks: {
      // Automatically hash password before inserting a new customer
      beforeCreate: async (customer: Customer) => {
        if (customer.password && !PasswordUtil.isBcryptHash(customer.password)) {
          customer.password = await PasswordUtil.hash(customer.password);
        }
      },
      // Automatically hash password before updating if changed
      beforeUpdate: async (customer: Customer) => {
        if (
          customer.changed('password') &&
          customer.password &&
          !PasswordUtil.isBcryptHash(customer.password)
        ) {
          customer.password = await PasswordUtil.hash(customer.password);
        }
      },
    },
  }
);

export default Customer;


import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { PasswordUtil } from '../utils/password';

export type AdminRole = 'super_admin' | 'salon_admin' | 'admin' | 'manager';

// 1. Interface for Admin attributes
export interface AdminAttributes {
  id: number;
  salon_id: number | null;
  name: string;
  email: string;
  password?: string;
  role: AdminRole;
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}

// 2. Creation attributes interface
export interface AdminCreationAttributes
  extends Optional<
    AdminAttributes,
    'id' | 'salon_id' | 'role' | 'is_active' | 'created_at' | 'updated_at'
  > {}

// 3. Admin Model class
export class Admin
  extends Model<AdminAttributes, AdminCreationAttributes>
  implements AdminAttributes
{
  declare id: number;
  declare salon_id: number | null;
  declare name: string;
  declare email: string;
  declare password: string;
  declare role: AdminRole;
  declare is_active: boolean;

  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  /**
   * Compare candidate plain-text password with stored hash (supports legacy plaintext migration).
   */
  public async comparePassword(candidatePassword: string): Promise<boolean> {
    if (!this.password) return false;
    if (!PasswordUtil.isBcryptHash(this.password)) {
      return PasswordUtil.safePlaintextCompare(candidatePassword, this.password);
    }
    return PasswordUtil.compare(candidatePassword, this.password);
  }

  /**
   * Never leak hashed password in JSON responses
   */
  public toJSON(): Record<string, unknown> {
    const values = { ...this.get() } as Record<string, unknown>;
    delete values.password;
    return values;
  }
}

Admin.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for admin user',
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
      comment: 'Foreign key referencing assigned salon (null for super_admin)',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Admin name is required' },
        len: { args: [2, 100], msg: 'Admin name must be between 2 and 100 characters' },
      },
      comment: 'Full name of the admin user',
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: {
        name: 'idx_admins_email_unique',
        msg: 'Admin email is already in use',
      },
      validate: {
        isEmail: { msg: 'Invalid email address format' },
        notEmpty: { msg: 'Email is required' },
      },
      set(value: string) {
        this.setDataValue('email', value.trim().toLowerCase());
      },
      comment: 'Unique admin email address',
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Password is required' },
        len: { args: [6, 255], msg: 'Password must be at least 6 characters' },
      },
      comment: 'Bcrypt hashed admin password',
    },
    role: {
      type: DataTypes.ENUM('super_admin', 'salon_admin', 'admin', 'manager'),
      allowNull: false,
      defaultValue: 'salon_admin',
      comment: 'Role for role-based access control',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Active flag for admin account status',
    },
  },
  {
    sequelize,
    tableName: 'admins',
    modelName: 'Admin',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        name: 'idx_admins_email_unique',
        fields: ['email'],
      },
      {
        name: 'idx_admins_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_admins_role',
        fields: ['role'],
      },
      {
        name: 'idx_admins_is_active',
        fields: ['is_active'],
      },
    ],
    hooks: {
      beforeCreate: async (admin: Admin) => {
        if (admin.password && !PasswordUtil.isBcryptHash(admin.password)) {
          admin.password = await PasswordUtil.hash(admin.password);
        }
      },
      beforeUpdate: async (admin: Admin) => {
        if (
          admin.changed('password') &&
          admin.password &&
          !PasswordUtil.isBcryptHash(admin.password)
        ) {
          admin.password = await PasswordUtil.hash(admin.password);
        }
      },
    },
  }
);

export default Admin;


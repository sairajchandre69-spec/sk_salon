import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

export type UserType = 'customer' | 'admin';

// 1. RefreshToken Attributes Interface
export interface RefreshTokenAttributes {
  id: number;
  token: string;
  user_type: UserType;
  user_id: number;
  salon_id: number | null;
  expires_at: Date;
  is_revoked: boolean;
  created_at?: Date;
  updated_at?: Date;
}

// 2. RefreshToken Creation Attributes
export interface RefreshTokenCreationAttributes
  extends Optional<
    RefreshTokenAttributes,
    'id' | 'salon_id' | 'is_revoked' | 'created_at' | 'updated_at'
  > {}

// 3. RefreshToken Model Class
export class RefreshToken
  extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes>
  implements RefreshTokenAttributes
{
  declare id: number;
  declare token: string;
  declare user_type: UserType;
  declare user_id: number;
  declare salon_id: number | null;
  declare expires_at: Date;
  declare is_revoked: boolean;

  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  /**
   * Helper to check if token is expired or revoked
   */
  public isValid(): boolean {
    return !this.is_revoked && new Date() < new Date(this.expires_at);
  }
}

RefreshToken.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for refresh token session',
    },
    token: {
      type: DataTypes.STRING(500),
      allowNull: false,
      unique: {
        name: 'idx_refresh_tokens_token_unique',
        msg: 'Refresh token must be unique',
      },
      comment: 'Opaque or JWT refresh token string',
    },
    user_type: {
      type: DataTypes.ENUM('customer', 'admin'),
      allowNull: false,
      comment: 'Polymorphic user discriminator (customer or admin)',
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'ID of the corresponding customer or admin',
    },
    salon_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: 'Salon scope for salon admin refresh tokens',
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'Absolute expiration date and time of the refresh token',
    },
    is_revoked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Revocation flag for logout or token rotation',
    },
  },
  {
    sequelize,
    tableName: 'refresh_tokens',
    modelName: 'RefreshToken',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        name: 'idx_refresh_tokens_token_unique',
        fields: ['token'],
      },
      {
        name: 'idx_refresh_tokens_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_refresh_tokens_user',
        fields: ['user_type', 'user_id'],
      },
      {
        name: 'idx_refresh_tokens_expires_at',
        fields: ['expires_at'],
      },
      {
        name: 'idx_refresh_tokens_is_revoked',
        fields: ['is_revoked'],
      },
    ],
  }
);

export default RefreshToken;


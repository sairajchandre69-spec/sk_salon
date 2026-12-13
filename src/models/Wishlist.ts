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

// 1. Wishlist Attributes Interface
export interface WishlistAttributes {
  id: number;
  salon_id: number;
  customer_id: number;
  service_id: number;
  created_at?: Date;
}

// 2. Wishlist Creation Attributes
export interface WishlistCreationAttributes
  extends Optional<WishlistAttributes, 'id' | 'created_at'> {}

// 3. Wishlist Model Class
export class Wishlist
  extends Model<WishlistAttributes, WishlistCreationAttributes>
  implements WishlistAttributes
{
  declare id: number;
  declare salon_id: number;
  declare customer_id: number;
  declare service_id: number;

  declare readonly created_at: Date;

  // Association mixins
  declare getCustomer: BelongsToGetAssociationMixin<Customer>;
  declare getService: BelongsToGetAssociationMixin<Service>;

  declare readonly salon?: Salon;
  declare readonly customer?: Customer;
  declare readonly service?: Service;
}

Wishlist.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for wishlist entry',
    },
    salon_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'salons',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      comment: 'Foreign key referencing salon of the wishlisted service',
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE', // Remove wishlist records if customer account is deleted
      comment: 'Foreign key referencing customer',
    },
    service_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'services',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE', // Remove wishlist records if service is deleted
      comment: 'Foreign key referencing service saved in wishlist',
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'Timestamp when service was bookmarked',
    },
  },
  {
    sequelize,
    tableName: 'wishlists',
    modelName: 'Wishlist',
    timestamps: true,
    updatedAt: false, // Wishlist entries only track insertion date
    underscored: true,
    createdAt: 'created_at',
    indexes: [
      // Enforces: "Prevent duplicate wishlist entries"
      {
        unique: true,
        name: 'idx_wishlist_customer_service_unique',
        fields: ['customer_id', 'service_id'],
      },
      {
        name: 'idx_wishlists_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_wishlists_customer_salon',
        fields: ['customer_id', 'salon_id'],
      },
      {
        name: 'idx_wishlists_customer_id',
        fields: ['customer_id'],
      },
      {
        name: 'idx_wishlists_service_id',
        fields: ['service_id'],
      },
    ],
  }
);

export default Wishlist;


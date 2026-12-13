import {
  DataTypes,
  Model,
  Optional,
  HasManyGetAssociationsMixin,
  HasManyCountAssociationsMixin,
} from 'sequelize';
import sequelize from '../config/database';

// 1. Service Attributes Interface
export interface ServiceAttributes {
  id: number;
  salon_id: number;
  service_name: string;
  description: string;
  price: number;
  duration_minutes: number;
  image: string | null;
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}

// 2. Service Creation Attributes
export interface ServiceCreationAttributes
  extends Optional<ServiceAttributes, 'id' | 'image' | 'is_active' | 'created_at' | 'updated_at'> { }

// 3. Service Model Class
export class Service
  extends Model<ServiceAttributes, ServiceCreationAttributes>
  implements ServiceAttributes {
  declare id: number;
  declare salon_id: number;
  declare service_name: string;
  declare description: string;
  declare price: number;
  declare duration_minutes: number;
  declare image: string | null;
  declare is_active: boolean;

  declare readonly created_at: Date;
  declare readonly updated_at: Date;

  // Association mixins
  declare getBookings: HasManyGetAssociationsMixin<any>;
  declare countBookings: HasManyCountAssociationsMixin;

  declare getWishlists: HasManyGetAssociationsMixin<any>;
  declare countWishlists: HasManyCountAssociationsMixin;
}

Service.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      comment: 'Primary key for service catalogue item',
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
      comment: 'Foreign key referencing salon offering this service',
    },
    service_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Service name is required' },
        len: { args: [3, 150], msg: 'Service name must be between 3 and 150 characters' },
      },
      comment: 'Title / name of the service',
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Service description is required' },
      },
      comment: 'Full description and details of the service',
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isDecimal: { msg: 'Price must be a valid decimal number' },
        min: { args: [0], msg: 'Price cannot be negative' },
      },
      get() {
        // Automatically cast MySQL DECIMAL string back to JavaScript number
        const rawValue = this.getDataValue('price');
        return rawValue === null ? 0 : parseFloat(rawValue as unknown as string);
      },
      comment: 'Price in local currency (DECIMAL 10,2)',
    },
    duration_minutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: 'Duration must be an integer' },
        min: { args: [5], msg: 'Duration must be at least 5 minutes' },
      },
      comment: 'Estimated service duration in minutes',
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: null,
      comment: 'Cover banner or promotional image URL',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Visibility flag for catalog listing and booking eligibility',
    },
  },
  {
    sequelize,
    tableName: 'services',
    modelName: 'Service',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        name: 'idx_services_salon_id',
        fields: ['salon_id'],
      },
      {
        name: 'idx_services_salon_active',
        fields: ['salon_id', 'is_active'],
      },
      {
        name: 'idx_services_name',
        fields: ['service_name'],
      },
      {
        name: 'idx_services_is_active',
        fields: ['is_active'],
      },
      {
        name: 'idx_services_price',
        fields: ['price'],
      },
    ],
  }
);

export default Service;

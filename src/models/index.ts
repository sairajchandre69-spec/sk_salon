import sequelize from '../config/database';
import { Customer } from './Customer';
import { Admin } from './Admin';
import { Staff } from './Staff';
import { Service } from './Service';
import { Booking } from './Booking';
import { Wishlist } from './Wishlist';
import { RefreshToken } from './RefreshToken';

// ==========================================
// 1. Customer <-> Booking Association (1:N)
// ==========================================
Customer.hasMany(Booking, {
  foreignKey: 'customer_id',
  as: 'bookings',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE',
});
Booking.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE',
});

// ==========================================
// 2. Service <-> Booking Association (1:N)
// ==========================================
Service.hasMany(Booking, {
  foreignKey: 'service_id',
  as: 'bookings',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE',
});
Booking.belongsTo(Service, {
  foreignKey: 'service_id',
  as: 'service',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE',
});

// ==========================================
// 3. Staff <-> Booking Association (1:N)
// ==========================================
Staff.hasMany(Booking, {
  foreignKey: 'staff_id',
  as: 'bookings',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE',
});
Booking.belongsTo(Staff, {
  foreignKey: 'staff_id',
  as: 'staff',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE',
});

// ==========================================
// 4. Customer <-> Wishlist Association (1:N)
// ==========================================
Customer.hasMany(Wishlist, {
  foreignKey: 'customer_id',
  as: 'wishlists',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Wishlist.belongsTo(Customer, {
  foreignKey: 'customer_id',
  as: 'customer',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// ==========================================
// 5. Service <-> Wishlist Association (1:N)
// ==========================================
Service.hasMany(Wishlist, {
  foreignKey: 'service_id',
  as: 'wishlisted_by',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Wishlist.belongsTo(Service, {
  foreignKey: 'service_id',
  as: 'service',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// ==========================================
// 6. Customer <-> Service Many-To-Many (through Wishlist)
// ==========================================
Customer.belongsToMany(Service, {
  through: Wishlist,
  foreignKey: 'customer_id',
  otherKey: 'service_id',
  as: 'wishlist_services',
});
Service.belongsToMany(Customer, {
  through: Wishlist,
  foreignKey: 'service_id',
  otherKey: 'customer_id',
  as: 'wishlisted_customers',
});

// Export all models and sequelize instance
export {
  sequelize,
  Customer,
  Admin,
  Staff,
  Service,
  Booking,
  Wishlist,
  RefreshToken,
};

export default {
  sequelize,
  Customer,
  Admin,
  Staff,
  Service,
  Booking,
  Wishlist,
  RefreshToken,
};


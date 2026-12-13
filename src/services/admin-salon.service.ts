import { Booking, Customer, Salon, Service, Staff } from '../models';
import { NotFoundError } from '../utils/errors';
import { getCustomersForSalon, getSalonMetrics } from './super-admin-salon.service';

export interface UpdateOwnSalonInput {
  salon_name?: string;
  owner_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  logo?: string | null;
  description?: string | null;
}

export class AdminSalonService {
  public async getOwnSalon(salonId: number): Promise<{
    salon: Salon;
    stats: Awaited<ReturnType<typeof getSalonMetrics>>;
  }> {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Assigned salon not found');
    }

    const stats = await getSalonMetrics(salonId);
    return { salon, stats };
  }

  public async updateOwnSalon(salonId: number, input: UpdateOwnSalonInput): Promise<Salon> {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Assigned salon not found');
    }

    if (input.salon_name !== undefined) salon.salon_name = input.salon_name.trim();
    if (input.owner_name !== undefined) salon.owner_name = input.owner_name.trim();
    if (input.phone !== undefined) salon.phone = input.phone.trim();
    if (input.address !== undefined) salon.address = input.address.trim();
    if (input.city !== undefined) salon.city = input.city.trim();
    if (input.state !== undefined) salon.state = input.state.trim();
    if (input.pincode !== undefined) salon.pincode = input.pincode.trim();
    if (input.logo !== undefined) salon.logo = input.logo;
    if (input.description !== undefined) salon.description = input.description;

    await salon.save();
    return salon;
  }

  public async getOwnCustomers(
    salonId: number,
    options: { search?: string; page?: number; limit?: number } = {}
  ) {
    return getCustomersForSalon(salonId, options);
  }

  public async getOwnCustomerById(salonId: number, customerId: number): Promise<{
    customer: Record<string, unknown>;
    bookings: Booking[];
  }> {
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in your salon');
    }

    const salonBookings = await Booking.findAll({
      where: { salon_id: salonId, customer_id: customerId },
      order: [
        ['booking_date', 'DESC'],
        ['start_time', 'DESC'],
      ],
      include: [
        { model: Service, as: 'service' },
        { model: Staff, as: 'staff' },
      ],
    });

    if (customer.salon_id !== salonId && salonBookings.length === 0) {
      throw new NotFoundError('Customer not found in your salon');
    }

    return {
      customer: customer.toJSON(),
      bookings: salonBookings,
    };
  }
}

export default new AdminSalonService();

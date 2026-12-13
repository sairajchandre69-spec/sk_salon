import { FastifyRequest, FastifyReply } from 'fastify';
import superAdminSalonService, {
  CreateOrAssignAdminInput,
  CreateSalonInput,
  SalonListFilters,
  UpdateSalonInput,
} from '../services/super-admin-salon.service';
import { ResponseUtil } from '../utils/response';
import { parsePositiveInt } from '../utils/pagination';
import { BadRequestError } from '../utils/errors';

export class SuperAdminSalonController {
  private parseId(rawId: string): number {
    const id = parsePositiveInt(rawId);
    if (!id) {
      throw new BadRequestError('Invalid salon ID');
    }
    return id;
  }

  public async getDashboard(_request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    try {
      const data = await superAdminSalonService.getPlatformDashboard();
      return ResponseUtil.success(reply, data, 'Super Admin dashboard retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve dashboard', error.statusCode || 500);
    }
  }

  public async createSalon(
    request: FastifyRequest<{ Body: CreateSalonInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salon = await superAdminSalonService.createSalon(request.body);
      return ResponseUtil.success(reply, salon, 'Salon created successfully', 201);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to create salon', error.statusCode || 500);
    }
  }

  public async getAllSalons(
    request: FastifyRequest<{ Querystring: SalonListFilters }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const data = await superAdminSalonService.getAllSalons(request.query);
      return ResponseUtil.success(reply, data, 'Salons retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salons', error.statusCode || 500);
    }
  }

  public async getSalonById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const data = await superAdminSalonService.getSalonById(salonId);
      return ResponseUtil.success(reply, data, 'Salon retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon', error.statusCode || 500);
    }
  }

  public async updateSalon(
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateSalonInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const salon = await superAdminSalonService.updateSalon(salonId, request.body);
      return ResponseUtil.success(reply, salon, 'Salon updated successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to update salon', error.statusCode || 500);
    }
  }

  public async approveSalon(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const salon = await superAdminSalonService.setSalonStatus(salonId, 'approve');
      return ResponseUtil.success(reply, salon, 'Salon approved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to approve salon', error.statusCode || 500);
    }
  }

  public async rejectSalon(
    request: FastifyRequest<{ Params: { id: string }; Body?: { rejection_reason?: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const salon = await superAdminSalonService.setSalonStatus(
        salonId,
        'reject',
        request.body?.rejection_reason
      );
      return ResponseUtil.success(reply, salon, 'Salon rejected successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to reject salon', error.statusCode || 500);
    }
  }

  public async suspendSalon(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const salon = await superAdminSalonService.setSalonStatus(salonId, 'suspend');
      return ResponseUtil.success(reply, salon, 'Salon suspended successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to suspend salon', error.statusCode || 500);
    }
  }

  public async activateSalon(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const salon = await superAdminSalonService.setSalonStatus(salonId, 'activate');
      return ResponseUtil.success(reply, salon, 'Salon activated successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to activate salon', error.statusCode || 500);
    }
  }

  public async deactivateSalon(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const result = await superAdminSalonService.deactivateSalon(salonId);
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to deactivate salon', error.statusCode || 500);
    }
  }

  public async createOrAssignAdmin(
    request: FastifyRequest<{ Params: { id: string }; Body: CreateOrAssignAdminInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const admin = await superAdminSalonService.createOrAssignSalonAdmin(salonId, request.body);
      return ResponseUtil.success(reply, admin, 'Salon admin assigned successfully', 201);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to assign salon admin', error.statusCode || 500);
    }
  }

  public async getSalonAdmins(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const admins = await superAdminSalonService.getSalonAdmins(salonId);
      return ResponseUtil.success(reply, admins, 'Salon admins retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon admins', error.statusCode || 500);
    }
  }

  public async getSalonCustomers(
    request: FastifyRequest<{
      Params: { id: string };
      Querystring: { search?: string; page?: number; limit?: number };
    }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const data = await superAdminSalonService.getSalonCustomers(salonId, request.query);
      return ResponseUtil.success(reply, data, 'Salon customers retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon customers', error.statusCode || 500);
    }
  }

  public async getSalonBookings(
    request: FastifyRequest<{
      Params: { id: string };
      Querystring: { date?: string; status?: string; page?: number; limit?: number };
    }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const data = await superAdminSalonService.getSalonBookings(salonId, request.query);
      return ResponseUtil.success(reply, data, 'Salon bookings retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon bookings', error.statusCode || 500);
    }
  }

  public async getSalonStats(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = this.parseId(request.params.id);
      const data = await superAdminSalonService.getSalonStats(salonId);
      return ResponseUtil.success(reply, data, 'Salon statistics retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon statistics', error.statusCode || 500);
    }
  }
}

export default new SuperAdminSalonController();

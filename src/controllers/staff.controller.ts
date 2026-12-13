import { FastifyRequest, FastifyReply } from 'fastify';
import staffService, { CreateStaffInput, UpdateStaffInput } from '../services/staff.service';
import { ResponseUtil } from '../utils/response';
import { getAuthenticatedSalonId } from '../plugins/authorize';

export interface StaffQuery {
  search?: string;
  specialization?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
}

export class StaffController {
  public async createStaff(
    request: FastifyRequest<{ Body: CreateStaffInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const staff = await staffService.createStaff(salonId, request.body);
      return ResponseUtil.success(reply, staff, 'Staff member created successfully', 201);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to create staff member', statusCode);
    }
  }

  public async updateStaff(
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateStaffInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const staffId = parseInt(request.params.id, 10);
      const updated = await staffService.updateStaff(salonId, staffId, request.body);
      return ResponseUtil.success(reply, updated, 'Staff member updated successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to update staff member', statusCode);
    }
  }

  public async deleteStaff(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const staffId = parseInt(request.params.id, 10);
      const result = await staffService.deleteStaff(salonId, staffId);
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to deactivate staff member', statusCode);
    }
  }

  public async getAllStaff(
    request: FastifyRequest<{ Querystring: StaffQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const result = await staffService.getAllStaff(salonId, request.query);
      return ResponseUtil.success(reply, result, 'Staff members retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve staff members', statusCode);
    }
  }

  public async getStaffById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const staffId = parseInt(request.params.id, 10);
      const staff = await staffService.getStaffById(salonId, staffId);
      return ResponseUtil.success(reply, staff, 'Staff member retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve staff member', statusCode);
    }
  }

  public async getStaffSchedule(
    request: FastifyRequest<{ Params: { id: string }; Querystring: { date: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const staffId = parseInt(request.params.id, 10);
      const schedule = await staffService.getStaffSchedule(salonId, staffId, request.query.date);
      return ResponseUtil.success(reply, schedule, 'Staff schedule retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve staff schedule', statusCode);
    }
  }
}

export default new StaffController();

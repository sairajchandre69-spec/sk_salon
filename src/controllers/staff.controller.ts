import { FastifyRequest, FastifyReply } from 'fastify';
import staffService, { CreateStaffInput, UpdateStaffInput } from '../services/staff.service';
import { ResponseUtil } from '../utils/response';

export interface StaffQuery {
  search?: string;
  specialization?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
}

export class StaffController {
  /**
   * Registers a new staff technician.
   */
  public async createStaff(
    request: FastifyRequest<{ Body: CreateStaffInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const staff = await staffService.createStaff(request.body);
      return ResponseUtil.success(reply, staff, 'Staff member created successfully', 201);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to create staff member', statusCode);
    }
  }

  /**
   * Updates an existing staff member.
   */
  public async updateStaff(
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateStaffInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const staffId = parseInt(request.params.id, 10);
      const updated = await staffService.updateStaff(staffId, request.body);
      return ResponseUtil.success(reply, updated, 'Staff member updated successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to update staff member', statusCode);
    }
  }

  /**
   * Deactivates a staff member.
   */
  public async deleteStaff(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const staffId = parseInt(request.params.id, 10);
      const result = await staffService.deleteStaff(staffId);
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to deactivate staff member', statusCode);
    }
  }

  /**
   * Retrieves all staff members with filtering and pagination.
   */
  public async getAllStaff(
    request: FastifyRequest<{ Querystring: StaffQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await staffService.getAllStaff(request.query);
      return ResponseUtil.success(reply, result, 'Staff members retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve staff members', statusCode);
    }
  }

  /**
   * Retrieves single staff member by ID.
   */
  public async getStaffById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const staffId = parseInt(request.params.id, 10);
      const staff = await staffService.getStaffById(staffId);
      return ResponseUtil.success(reply, staff, 'Staff member retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve staff member', statusCode);
    }
  }

  /**
   * Retrieves appointment schedule for a specific staff member.
   */
  public async getStaffSchedule(
    request: FastifyRequest<{ Params: { id: string }; Querystring: { date: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const staffId = parseInt(request.params.id, 10);
      const schedule = await staffService.getStaffSchedule(staffId, request.query.date);
      return ResponseUtil.success(reply, schedule, 'Staff schedule retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve staff schedule', statusCode);
    }
  }
}

export default new StaffController();


import { FastifyReply } from 'fastify';

export interface StandardApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
}

export class ResponseUtil {
  /**
   * Sends a standardized successful JSON response
   */
  public static success<T>(
    reply: FastifyReply,
    data: T,
    message: string = 'Operation successful',
    statusCode: number = 200
  ): FastifyReply {
    const payload: StandardApiResponse<T> = {
      success: true,
      message,
      data,
    };
    return reply.status(statusCode).send(payload);
  }

  /**
   * Sends a standardized error JSON response
   */
  public static error(
    reply: FastifyReply,
    message: string = 'Something went wrong',
    statusCode: number = 500,
    data: null = null
  ): FastifyReply {
    const payload: StandardApiResponse<null> = {
      success: false,
      message,
      data,
    };
    return reply.status(statusCode).send(payload);
  }
}

export default ResponseUtil;


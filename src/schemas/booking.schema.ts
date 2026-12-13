export const createBookingSchema = {
  body: {
    type: 'object',
    required: ['service_id', 'booking_date', 'start_time'],
    properties: {
      salon_id: { type: ['integer', 'null'], minimum: 1 },
      service_id: { type: 'integer', minimum: 1 },
      staff_id: { type: ['integer', 'null'], minimum: 1 },
      booking_date: {
        type: 'string',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$',
      },
      start_time: {
        type: 'string',
        pattern: '^([01]\\d|2[0-3]):([0-5]\\d)(:[0-5]\\d)?$',
      },
      customer_note: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
};

export const checkSlotsSchema = {
  querystring: {
    type: 'object',
    required: ['service_id', 'date'],
    properties: {
      service_id: { type: 'string' },
      date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
      staff_id: { type: 'string' },
    },
  },
};

export const bookingIdParamSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
};

export const assignStaffSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  body: {
    type: 'object',
    required: ['staff_id'],
    properties: {
      staff_id: { type: 'integer', minimum: 1 },
    },
    additionalProperties: false,
  },
};

export const updateStatusSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  body: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['accepted', 'rejected', 'completed'] },
      staff_id: { type: 'integer', minimum: 1 },
      rejection_reason: { type: 'string' },
    },
    additionalProperties: false,
  },
};


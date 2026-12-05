export const createStaffSchema = {
  body: {
    type: 'object',
    required: ['name', 'email', 'phone', 'specialization'],
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email' },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      specialization: { type: 'string', minLength: 2, maxLength: 150 },
      is_active: { type: 'boolean' },
    },
    additionalProperties: false,
  },
};

export const updateStaffSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email' },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      specialization: { type: 'string', minLength: 2, maxLength: 150 },
      is_active: { type: 'boolean' },
    },
    additionalProperties: false,
  },
};


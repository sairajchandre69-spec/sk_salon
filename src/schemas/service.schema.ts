export const createServiceSchema = {
  body: {
    type: 'object',
    required: ['service_name', 'description', 'price', 'duration_minutes'],
    properties: {
      service_name: { type: 'string', minLength: 3, maxLength: 150 },
      description: { type: 'string', minLength: 5 },
      price: { type: 'number', minimum: 0 },
      duration_minutes: { type: 'integer', minimum: 5 },
      image: { type: ['string', 'null'] },
      is_active: { type: 'boolean' },
    },
    additionalProperties: false,
  },
};

export const updateServiceSchema = {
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
      service_name: { type: 'string', minLength: 3, maxLength: 150 },
      description: { type: 'string', minLength: 5 },
      price: { type: 'number', minimum: 0 },
      duration_minutes: { type: 'integer', minimum: 5 },
      image: { type: ['string', 'null'] },
      is_active: { type: 'boolean' },
    },
    additionalProperties: false,
  },
};


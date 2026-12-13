export const addWishlistSchema = {
  body: {
    type: 'object',
    required: ['service_id'],
    properties: {
      service_id: { type: 'integer', minimum: 1 },
    },
    additionalProperties: false,
  },
};

export const wishlistIdParamSchema = {
  params: {
    type: 'object',
    required: ['serviceId'],
    properties: {
      serviceId: { type: 'string', pattern: '^[0-9]+$' },
    },
  },
};

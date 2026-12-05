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
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
};


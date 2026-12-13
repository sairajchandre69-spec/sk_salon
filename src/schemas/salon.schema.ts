export const salonIdParamSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', pattern: '^[0-9]+$' },
    },
  },
};

export const createSalonSchema = {
  body: {
    type: 'object',
    required: ['salon_name', 'owner_name', 'email', 'phone', 'address', 'city', 'state', 'pincode'],
    properties: {
      salon_name: { type: 'string', minLength: 2, maxLength: 150 },
      salon_slug: { type: 'string', minLength: 2, maxLength: 180 },
      owner_name: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email', maxLength: 150 },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      address: { type: 'string', minLength: 3 },
      city: { type: 'string', minLength: 2, maxLength: 100 },
      state: { type: 'string', minLength: 2, maxLength: 100 },
      pincode: { type: 'string', minLength: 4, maxLength: 20 },
      logo: { type: ['string', 'null'] },
      description: { type: ['string', 'null'] },
      status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'suspended'] },
      subscription_plan: { type: 'string', enum: ['free_trial', 'basic', 'premium', 'enterprise'] },
      subscription_status: {
        type: 'string',
        enum: ['trialing', 'active', 'inactive', 'expired', 'cancelled'],
      },
      subscription_start_date: { type: ['string', 'null'] },
      subscription_end_date: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
};

export const updateSalonSchema = {
  params: salonIdParamSchema.params,
  body: {
    type: 'object',
    properties: {
      salon_name: { type: 'string', minLength: 2, maxLength: 150 },
      salon_slug: { type: 'string', minLength: 2, maxLength: 180 },
      owner_name: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email', maxLength: 150 },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      address: { type: 'string', minLength: 3 },
      city: { type: 'string', minLength: 2, maxLength: 100 },
      state: { type: 'string', minLength: 2, maxLength: 100 },
      pincode: { type: 'string', minLength: 4, maxLength: 20 },
      logo: { type: ['string', 'null'] },
      description: { type: ['string', 'null'] },
      status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'suspended'] },
      is_active: { type: 'boolean' },
      subscription_plan: { type: 'string', enum: ['free_trial', 'basic', 'premium', 'enterprise'] },
      subscription_status: {
        type: 'string',
        enum: ['trialing', 'active', 'inactive', 'expired', 'cancelled'],
      },
      subscription_start_date: { type: ['string', 'null'] },
      subscription_end_date: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
};

export const updateOwnSalonSchema = {
  body: {
    type: 'object',
    properties: {
      salon_name: { type: 'string', minLength: 2, maxLength: 150 },
      owner_name: { type: 'string', minLength: 2, maxLength: 100 },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      address: { type: 'string', minLength: 3 },
      city: { type: 'string', minLength: 2, maxLength: 100 },
      state: { type: 'string', minLength: 2, maxLength: 100 },
      pincode: { type: 'string', minLength: 4, maxLength: 20 },
      logo: { type: ['string', 'null'] },
      description: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
};

export const rejectSalonSchema = {
  params: salonIdParamSchema.params,
  body: {
    type: 'object',
    properties: {
      rejection_reason: { type: 'string', minLength: 2, maxLength: 1000 },
    },
    additionalProperties: false,
  },
};

export const createOrAssignSalonAdminSchema = {
  params: salonIdParamSchema.params,
  body: {
    type: 'object',
    properties: {
      admin_id: { type: 'integer', minimum: 1 },
      name: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email', maxLength: 150 },
      password: { type: 'string', minLength: 6, maxLength: 255 },
      is_active: { type: 'boolean' },
    },
    additionalProperties: false,
  },
};

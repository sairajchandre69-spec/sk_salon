export const registerSchema = {
  body: {
    type: 'object',
    required: ['name', 'email', 'phone', 'password'],
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email', minLength: 5, maxLength: 150 },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      password: { type: 'string', minLength: 6, maxLength: 255 },
      profile_image: { type: ['string', 'null'] },
      salon_id: { type: ['integer', 'null'], minimum: 1 },
    },
    additionalProperties: false,
  },
};

export const loginSchema = {
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email' },
      password: { type: 'string', minLength: 1 },
    },
    additionalProperties: false,
  },
};

export const refreshSchema = {
  body: {
    type: 'object',
    required: ['refreshToken'],
    properties: {
      refreshToken: { type: 'string', minLength: 10 },
    },
    additionalProperties: false,
  },
};

export const logoutSchema = {
  body: {
    type: 'object',
    properties: {
      refreshToken: { type: 'string' },
    },
    additionalProperties: false,
  },
};


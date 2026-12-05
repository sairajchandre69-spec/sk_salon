export const updateProfileSchema = {
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 100 },
      phone: { type: 'string', minLength: 7, maxLength: 20 },
      email: { type: 'string', format: 'email' },
      profile_image: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
};

export const changePasswordSchema = {
  body: {
    type: 'object',
    required: ['currentPassword', 'newPassword'],
    properties: {
      currentPassword: { type: 'string', minLength: 1 },
      newPassword: { type: 'string', minLength: 6 },
    },
    additionalProperties: false,
  },
};


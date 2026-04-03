const Joi = require('joi');

/**
 * Validation middleware factory
 * @param {Object} schema - Joi validation schema
 * @param {string} property - Request property to validate (body, query, params)
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, '')
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  };
};

// Auth schemas
const authSchemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(50).required().messages({
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 50 characters',
      'any.required': 'Name is required'
    }),
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password must be at least 6 characters',
      'any.required': 'Password is required'
    }),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
      'any.only': 'Passwords do not match',
      'any.required': 'Please confirm your password'
    })
  }),

  login: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().required().messages({
      'any.required': 'Password is required'
    })
  }),

  updateProfile: Joi.object({
    name: Joi.string().min(2).max(50),
    avatar: Joi.string().uri(),
    preferences: Joi.object({
      theme: Joi.string().valid('light', 'dark', 'system'),
      language: Joi.string().length(2)
    })
  })
};

// AI request schemas
const aiSchemas = {
  chat: Joi.object({
    message: Joi.string().min(1).max(5000).required().messages({
      'string.min': 'Message cannot be empty',
      'string.max': 'Message is too long (max 5000 characters)',
      'any.required': 'Message is required'
    }),
    context: Joi.string().max(10000),
    temperature: Joi.number().min(0).max(2).default(0.7),
    maxTokens: Joi.number().min(1).max(4000).default(500)
  }),

  generateContent: Joi.object({
    prompt: Joi.string().min(1).max(2000).required(),
    type: Joi.string().valid('email', 'summary', 'article', 'code', 'other'),
    tone: Joi.string().valid('professional', 'casual', 'friendly', 'formal'),
    length: Joi.string().valid('short', 'medium', 'long')
  }),

  autofill: Joi.object({
    fields: Joi.array().items(Joi.string()).min(1).required(),
    context: Joi.string().required()
  })
};

// User schemas
const userSchemas = {
  updatePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
    confirmNewPassword: Joi.string().valid(Joi.ref('newPassword')).required()
  })
};

module.exports = {
  validate,
  authSchemas,
  aiSchemas,
  userSchemas
};
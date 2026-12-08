import mongoose from 'mongoose';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const validateObjectIdParam = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return res.status(400).json({
      success: false,
      message: `Invalid ${paramName} parameter.`,
    });
  }
  next();
};

export const validateRegisterInput = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
    return res.status(400).json({
      success: false,
      message: 'Name must be between 2 and 60 characters.',
    });
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.',
    });
  }

  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return res.status(400).json({
      success: false,
      message: 'Password must be between 6 and 128 characters.',
    });
  }

  next();
};

export const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.',
    });
  }

  if (typeof password !== 'string' || password.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Password is required.',
    });
  }

  next();
};

export const validateChatSendInput = (req, res, next) => {
  const { conversationId, message } = req.body || {};

  if (conversationId && !mongoose.Types.ObjectId.isValid(conversationId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid conversationId.',
    });
  }

  if (typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Message cannot be empty.',
    });
  }

  if (message.length > 20000) {
    return res.status(400).json({
      success: false,
      message: 'Message is too long (maximum 20,000 characters).',
    });
  }

  next();
};

export const validateRegenerateInput = (req, res, next) => {
  const { conversationId } = req.body || {};

  if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid conversationId is required.',
    });
  }

  next();
};

export const validateRenameConversationInput = (req, res, next) => {
  const { title } = req.body || {};
  if (typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 120) {
    return res.status(400).json({
      success: false,
      message: 'Title must be between 1 and 120 characters.',
    });
  }
  next();
};

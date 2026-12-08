import Settings from '../models/Settings.js';
import { getSupportedModels, resolveSupportedModel } from '../services/aiService.js';

const getOrCreateUserSettings = async (userId, defaultModel) => {
  let settings = await Settings.findOne({ userId });
  if (!settings) {
    settings = await Settings.create({
      userId,
      theme: 'dark',
      defaultModel,
      systemInstructions: '',
      streamResponses: true,
    });
  }
  return settings;
};

/**
 * @desc    Get user settings and backend-supported models
 * @route   GET /api/settings
 * @access  Private
 */
export const getSettings = async (req, res, next) => {
  try {
    const { models, defaultModel, apiConfigured } = await getSupportedModels();
    const settings = await getOrCreateUserSettings(req.user._id, defaultModel);

    // Ensure stored defaultModel is still valid against active backend config
    const effectiveModel = models.includes(settings.defaultModel)
      ? settings.defaultModel
      : defaultModel;

    if (settings.defaultModel !== effectiveModel) {
      settings.defaultModel = effectiveModel;
      await settings.save();
    }

    res.status(200).json({
      success: true,
      settings,
      availableModels: models,
      apiConfigured,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user settings
 * @route   PUT /api/settings
 * @access  Private
 */
export const updateSettings = async (req, res, next) => {
  try {
    const { theme, defaultModel, systemInstructions, streamResponses } = req.body || {};
    const { models, defaultModel: fallbackModel, apiConfigured } = await getSupportedModels();
    const settings = await getOrCreateUserSettings(req.user._id, fallbackModel);

    if (theme !== undefined) {
      if (theme !== 'dark' && theme !== 'light') {
        return res.status(400).json({
          success: false,
          message: 'Theme must be either "dark" or "light".',
        });
      }
      settings.theme = theme;
    }

    if (defaultModel !== undefined) {
      settings.defaultModel = await resolveSupportedModel(defaultModel);
    }

    if (systemInstructions !== undefined) {
      if (typeof systemInstructions !== 'string' || systemInstructions.length > 2000) {
        return res.status(400).json({
          success: false,
          message: 'System instructions must be a string up to 2000 characters.',
        });
      }
      settings.systemInstructions = systemInstructions.trim();
    }

    if (streamResponses !== undefined) {
      settings.streamResponses = Boolean(streamResponses);
    }

    await settings.save();

    res.status(200).json({
      success: true,
      message: 'Settings updated successfully.',
      settings,
      availableModels: models,
      apiConfigured,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

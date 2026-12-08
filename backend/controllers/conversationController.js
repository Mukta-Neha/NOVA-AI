import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { escapeRegex } from '../utils/textUtils.js';

/**
 * @desc    Fetch user's conversations, with optional search query (?q=...)
 * @route   GET /api/conversations
 * @access  Private
 */
export const getConversations = async (req, res, next) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (!query) {
      const conversations = await Conversation.find({ userId: req.user._id })
        .select('-messages')
        .sort({ lastMessageAt: -1, updatedAt: -1 })
        .lean();

      return res.status(200).json({
        success: true,
        conversations,
      });
    }

    const regex = new RegExp(escapeRegex(query), 'i');

    const matchingMessageConvIds = await Message.distinct('conversationId', {
      userId: req.user._id,
      content: regex,
    });

    const conversations = await Conversation.find({
      userId: req.user._id,
      $or: [{ title: regex }, { _id: { $in: matchingMessageConvIds } }],
    })
      .select('-messages')
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new conversation
 * @route   POST /api/conversations
 * @access  Private
 */
export const createConversation = async (req, res, next) => {
  try {
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const title = rawTitle ? rawTitle.slice(0, 120) : 'New Chat';
    const category =
      typeof req.body?.category === 'string' ? req.body.category : 'chat';

    const conversation = await Conversation.create({
      userId: req.user._id,
      title,
      category,
      messages: [],
      lastMessageAt: new Date(),
    });

    res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single conversation and its messages (owner only)
 * @route   GET /api/conversations/:id
 * @access  Private
 */
export const getConversationById = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const messages = await Message.find({
      conversationId: conversation._id,
      userId: req.user._id,
    })
      .sort({ timestamp: 1, createdAt: 1 })
      .lean();

    res.status(200).json({
      success: true,
      conversation,
      messages,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Rename a conversation (owner only)
 * @route   PUT /api/conversations/:id
 * @access  Private
 */
export const updateConversation = async (req, res, next) => {
  try {
    const title = req.body.title.trim().slice(0, 120);

    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title },
      { new: true }
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a conversation and all its messages (owner only)
 * @route   DELETE /api/conversations/:id
 * @access  Private
 */
export const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    await Message.deleteMany({
      conversationId: conversation._id,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: 'Conversation deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear all messages inside a conversation
 * @route   DELETE /api/conversations/:id/messages
 * @access  Private
 */
export const clearConversationMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    await Message.deleteMany({
      conversationId: conversation._id,
      userId: req.user._id,
    });

    conversation.title = 'New Chat';
    conversation.messages = [];
    conversation.lastMessageAt = new Date();
    await conversation.save();

    res.status(200).json({
      success: true,
      message: 'Conversation cleared.',
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a specific message inside a conversation (owner only)
 * @route   DELETE /api/conversations/:id/messages/:messageId
 * @access  Private
 */
export const deleteMessage = async (req, res, next) => {
  try {
    const { id, messageId } = req.params;

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const deleted = await Message.findOneAndDelete({
      _id: messageId,
      conversationId: conversation._id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
      });
    }

    await Conversation.updateOne(
      { _id: conversation._id },
      { $pull: { messages: deleted._id } }
    );

    res.status(200).json({
      success: true,
      message: 'Message deleted.',
      deletedMessageId: deleted._id,
    });
  } catch (error) {
    next(error);
  }
};

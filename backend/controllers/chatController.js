import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Settings from '../models/Settings.js';
import {
  createResponseText,
  getOpenAIClient,
  handleAiControllerError,
  resolveSupportedModel,
  sendSSEEvent,
  setupSSEHeaders,
  streamResponseText,
} from '../services/aiService.js';
import { generateTitleFromMessage } from '../utils/textUtils.js';

const MAX_CONTEXT_MESSAGES = 20;

const BASE_SYSTEM_INSTRUCTIONS = `You are NOVA AI, a friendly, intelligent, and reliable personal AI assistant designed for students, developers, and job seekers.
You answer questions accurately across programming, mathematics, science, technology, general knowledge, education, career guidance, interview preparation, and writing.
Use clear structure, clean Markdown formatting, and fenced code blocks with explicit language tags (e.g. \`\`\`javascript, \`\`\`python) whenever sharing code.
Never claim to have executed code or viewed images unless an execution or vision tool is actually active.`;

const buildInstructions = (userSettings) => {
  const custom = userSettings?.systemInstructions?.trim();
  if (!custom) return BASE_SYSTEM_INSTRUCTIONS;
  return `${BASE_SYSTEM_INSTRUCTIONS}\n\nUser preferences:\n${custom}`;
};

const buildResponsesInput = (historyMessages) => {
  return historyMessages.slice(-MAX_CONTEXT_MESSAGES).map((m) => ({
    role: m.role,
    content: m.content,
  }));
};

const persistAssistantMessage = async ({
  conversation,
  userId,
  content,
  model,
}) => {
  const now = new Date();
  const assistantMessage = await Message.create({
    conversationId: conversation._id,
    userId,
    role: 'assistant',
    content,
    timestamp: now,
    metadata: { model },
  });

  conversation.messages.push(assistantMessage._id);
  conversation.lastMessageAt = now;
  await conversation.save();

  return assistantMessage;
};

const executeChatGeneration = async ({
  req,
  res,
  conversation,
  userMessage = null,
  historyMessages,
  model,
  instructions,
  useStream,
}) => {
  const input = buildResponsesInput(historyMessages);

  if (!useStream) {
    const assistantContent =
      (await createResponseText({ model, instructions, input })) ||
      'I could not generate a response. Please try again.';

    const assistantMessage = await persistAssistantMessage({
      conversation,
      userId: req.user._id,
      content: assistantContent,
      model,
    });

    return res.status(200).json({
      success: true,
      conversation,
      ...(userMessage ? { userMessage } : {}),
      assistantMessage,
    });
  }

  setupSSEHeaders(res);
  sendSSEEvent(res, 'meta', {
    conversation,
    ...(userMessage ? { userMessage } : {}),
    model,
  });

  const abortController = new AbortController();
  let clientClosed = false;

  const handleClose = () => {
    if (!res.writableEnded) {
      clientClosed = true;
      abortController.abort();
    }
  };
  req.on('close', handleClose);

  let partialBuffer = '';

  try {
    const finalText = await streamResponseText({
      model,
      instructions,
      input,
      signal: abortController.signal,
      onDelta: (delta) => {
        partialBuffer += delta;
        sendSSEEvent(res, 'delta', { content: delta });
      },
    });

    if (finalText) {
      const assistantMessage = await persistAssistantMessage({
        conversation,
        userId: req.user._id,
        content: finalText,
        model,
      });

      if (!clientClosed) {
        sendSSEEvent(res, 'done', {
          conversation,
          assistantMessage,
        });
      }
    } else if (!clientClosed) {
      sendSSEEvent(res, 'error', {
        message: 'AI returned an empty response. Please try again.',
      });
    }
  } catch (error) {
    if (clientClosed || error.name === 'AbortError') {
      const partial = partialBuffer.trim();
      if (partial) {
        await persistAssistantMessage({
          conversation,
          userId: req.user._id,
          content: partial,
          model,
        });
      }
    } else {
      throw error;
    }
  } finally {
    req.off('close', handleClose);
    if (!res.writableEnded) {
      res.end();
    }
  }
};

/**
 * @desc    Send a chat message and get AI response via OpenAI Responses API
 * @route   POST /api/chat
 * @access  Private
 */
export const sendMessage = async (req, res, next) => {
  try {
    const { conversationId, message, stream, model: requestedModel } = req.body;
    const trimmedMessage = message.trim();

    // Ensure AI client is configured before writing to DB
    getOpenAIClient();

    const userSettings = await Settings.findOne({ userId: req.user._id }).lean();
    const model = await resolveSupportedModel(
      requestedModel || userSettings?.defaultModel
    );
    const useStream =
      typeof stream === 'boolean'
        ? stream
        : req.headers.accept?.includes('text/event-stream') ||
          userSettings?.streamResponses !== false;

    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({
        _id: conversationId,
        userId: req.user._id,
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found.',
        });
      }
    } else {
      conversation = await Conversation.create({
        userId: req.user._id,
        title: generateTitleFromMessage(trimmedMessage),
        messages: [],
        lastMessageAt: new Date(),
      });
    }

    const existingMessages = await Message.find({
      conversationId: conversation._id,
      userId: req.user._id,
    })
      .sort({ timestamp: 1, createdAt: 1 })
      .lean();

    if (existingMessages.length === 0 && conversation.title === 'New Chat') {
      conversation.title = generateTitleFromMessage(trimmedMessage);
    }

    const now = new Date();
    const userMessage = await Message.create({
      conversationId: conversation._id,
      userId: req.user._id,
      role: 'user',
      content: trimmedMessage,
      timestamp: now,
      metadata: { model },
    });

    conversation.messages.push(userMessage._id);
    conversation.lastMessageAt = now;
    await conversation.save();

    await executeChatGeneration({
      req,
      res,
      conversation,
      userMessage,
      historyMessages: [...existingMessages, userMessage],
      model,
      instructions: buildInstructions(userSettings),
      useStream,
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

/**
 * @desc    Regenerate the latest AI response in a conversation
 * @route   POST /api/chat/regenerate
 * @access  Private
 */
export const regenerateResponse = async (req, res, next) => {
  try {
    const { conversationId, stream, model: requestedModel } = req.body;

    getOpenAIClient();

    const userSettings = await Settings.findOne({ userId: req.user._id }).lean();
    const model = await resolveSupportedModel(
      requestedModel || userSettings?.defaultModel
    );
    const useStream =
      typeof stream === 'boolean'
        ? stream
        : req.headers.accept?.includes('text/event-stream') ||
          userSettings?.streamResponses !== false;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const messages = await Message.find({
      conversationId: conversation._id,
      userId: req.user._id,
    }).sort({ timestamp: 1, createdAt: 1 });

    if (messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No messages found in this conversation to regenerate.',
      });
    }

    const lastMessage = messages[messages.length - 1];
    let contextMessages = messages;

    if (lastMessage.role === 'assistant') {
      await Message.deleteOne({ _id: lastMessage._id, userId: req.user._id });
      conversation.messages = conversation.messages.filter(
        (id) => id.toString() !== lastMessage._id.toString()
      );
      await conversation.save();
      contextMessages = messages.slice(0, -1);
    }

    const hasUserMessage = contextMessages.some((m) => m.role === 'user');
    if (!hasUserMessage) {
      return res.status(400).json({
        success: false,
        message: 'No user prompt found to regenerate a response for.',
      });
    }

    await executeChatGeneration({
      req,
      res,
      conversation,
      historyMessages: contextMessages,
      model,
      instructions: buildInstructions(userSettings),
      useStream,
    });
  } catch (error) {
    handleAiControllerError(error, res, next);
  }
};

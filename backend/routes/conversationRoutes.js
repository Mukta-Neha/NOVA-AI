import { Router } from 'express';
import {
  getConversations,
  createConversation,
  getConversationById,
  updateConversation,
  deleteConversation,
  clearConversationMessages,
  deleteMessage,
} from '../controllers/conversationController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  validateObjectIdParam,
  validateRenameConversationInput,
} from '../middleware/validateRequest.js';

const router = Router();

router.use(protect);

router.get('/', getConversations);
router.post('/', createConversation);
router.get('/:id', validateObjectIdParam('id'), getConversationById);
router.put(
  '/:id',
  validateObjectIdParam('id'),
  validateRenameConversationInput,
  updateConversation
);
router.delete('/:id', validateObjectIdParam('id'), deleteConversation);
router.delete('/:id/messages', validateObjectIdParam('id'), clearConversationMessages);
router.delete(
  '/:id/messages/:messageId',
  validateObjectIdParam('id'),
  validateObjectIdParam('messageId'),
  deleteMessage
);

export default router;

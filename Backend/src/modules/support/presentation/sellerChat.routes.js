import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../../../shared/constants/roles.js';
import { sendCommand, sendData } from '../../../shared/http/respond.js';
import { validate } from '../../../shared/http/validate.js';
import { authenticate, authorize } from '../../../shared/middleware/authenticate.js';
import { requirePermission } from '../../../shared/middleware/permission.js';
import { createRateLimiter } from '../../../shared/middleware/rateLimit.js';
import { objectIdSchema } from '../../../shared/validators/common.js';
import { closeChat, getChatForAdmin, getMyChat, getMyChatById, listChatAgents, listChatsForAdmin, listMyChats, markChatReadByAgent, markMyChatRead, replyAsAgent, sendSellerMessage, transferChat } from '../application/sellerChat.service.js';

const content = { body: z.string().trim().max(2000).default(''), attachments: z.array(z.string().max(300)).max(3).default([]) };
const messageBody = z.object(content);
const sellerMessage = z.object({ ...content, orderId: objectIdSchema.optional() });
const historyQuery = z.object({ limit: z.coerce.number().int().min(1).max(50).default(20), cursor: objectIdSchema.optional() });
const idParams = z.object({ id: objectIdSchema });
const listQuery = z.object({ status: z.enum(['OPEN', 'CLOSED']).default('OPEN') });

const route = (handler) => async (req, res, next) => {
  try {
    return await handler(req, res);
  } catch (error) {
    return next(error);
  }
};

// Mounted at /api/seller/v1/support, alongside the channels route (help.routes.js). The chat is the seller
// ACCOUNT's, shared by the owner and any seller-staff user signed in under it.
export function createSellerChatRouter() {
  const router = Router();
  const sellerOnly = [authenticate, authorize(ROLES.SELLER, ROLES.SELLER_STAFF)];
  const sendLimit = createRateLimiter({ name: 'seller-chat-send', windowMs: 60_000, limit: 20 });

  router.get('/chat', ...sellerOnly, route(async (req, res) => sendData(res, await getMyChat(req.auth.sellerId))));
  router.post('/chat/read', ...sellerOnly, route(async (req, res) => sendCommand(res, await markMyChatRead(req.auth.sellerId))));
  router.get('/chats', ...sellerOnly, validate({ query: historyQuery }), route(async (req, res) => sendData(res, await listMyChats(req.auth.sellerId, req.query))));
  router.get('/chats/:id', ...sellerOnly, validate({ params: idParams }), route(async (req, res) => sendData(res, await getMyChatById(req.auth.sellerId, req.params.id))));
  router.post('/chat/messages', ...sellerOnly, sendLimit, validate({ body: sellerMessage }), route(async (req, res) =>
    sendCommand(res, await sendSellerMessage(req.auth.sellerId, req.auth.userId, req.body), { status: 201 })));
  return router;
}

// Mounted at /api/admin/v1/seller-chats.
export function createAdminSellerChatRouter() {
  const router = Router();
  router.use(authenticate, authorize(ROLES.ADMIN), requirePermission('support.sellerchat.handle'));

  router.get('/', validate({ query: listQuery }), route(async (req, res) => sendData(res, await listChatsForAdmin(req.query))));
  router.get('/agents', route(async (_req, res) => sendData(res, await listChatAgents())));
  router.get('/:id', validate({ params: idParams }), route(async (req, res) => sendData(res, await getChatForAdmin(req.params.id))));
  router.post('/:id/messages', validate({ params: idParams, body: messageBody }), route(async (req, res) =>
    sendCommand(res, await replyAsAgent(req.params.id, req.body, req.auth.userId), { status: 201 })));
  router.post('/:id/read', validate({ params: idParams }), route(async (req, res) => sendCommand(res, await markChatReadByAgent(req.params.id))));
  router.post('/:id/transfer', validate({ params: idParams, body: z.object({ agentId: objectIdSchema }) }), route(async (req, res) =>
    sendCommand(res, await transferChat(req.params.id, req.body.agentId, req.auth.userId))));
  router.post('/:id/close', validate({ params: idParams }), route(async (req, res) => sendCommand(res, await closeChat(req.params.id))));
  return router;
}

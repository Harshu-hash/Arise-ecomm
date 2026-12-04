import { env } from '../../../config/env.js';
import { emitTo, rooms } from '../../../infrastructure/realtime/socket.js';
import { AppError, NotFoundError, ValidationError } from '../../../shared/errors/AppError.js';
import { deviceUrl } from '../../../shared/utils/mediaUrl.js';
import { signFileToken } from '../../../shared/utils/signedUrl.js';
import { getSellerOwnerEmail, getSellerSummaries, User } from '../../identity/public/index.js';
import { notify } from '../../notification/public/index.js';
import { SellerChatConversation, SellerChatMessage } from '../infrastructure/persistence/sellerChat.model.js';

// Live chat between a seller (owner or staff, shared) and the Arise seller-support team. Same shape and HTTP-write /
// socket-hint pattern as the customer support chat (see chat.service.js), kept as its own module/collection/permission
// so seller support can be staffed separately from customer support.

const AGENT_NAME = 'Arise Seller Support';
const MAX_ATTACHMENTS = 3;
const ATTACHMENT_URL_TTL_SECONDS = 3600;
const PHOTO_PREVIEW = 'Photo';
const iso = (date) => date.toISOString();

// Photos are private files in the sender's own folder: private/chat/<senderId>/<uuid>.<ext> (shared folder with
// customer chat attachments; sender ids never collide across the two).
const ownAttachment = (senderId, key) => new RegExp(`^private/chat/${String(senderId).replace(/[^\w-]/g, '')}/[0-9a-f-]{36}\\.[a-z0-9]{3,4}$`).test(String(key));

function attachmentUrl(key) {
  const [, folder, ownerId, file] = key.split('/');
  return deviceUrl(`${env.PUBLIC_ORIGIN}/api/seller/v1/uploads/private/${folder}/${ownerId}/${file}?token=${signFileToken(key, ATTACHMENT_URL_TTL_SECONDS)}`);
}

const toMessageDto = (message) => ({
  id: String(message._id),
  authorType: message.senderType,
  authorDisplayName: { AGENT: AGENT_NAME, SYSTEM: 'System' }[message.senderType] ?? 'You',
  body: message.body,
  attachments: (message.attachments ?? []).map((key) => ({ id: key, url: attachmentUrl(key) })),
  createdAt: iso(message.createdAt),
});

const toConversationDto = (conversation, { messages, forAdmin = false } = {}) => ({
  id: String(conversation._id),
  status: conversation.status,
  orderId: conversation.orderId,
  createdAt: iso(conversation.createdAt),
  lastMessageAt: iso(conversation.lastMessageAt),
  lastMessagePreview: conversation.lastMessagePreview,
  unreadCount: forAdmin ? conversation.agentUnread : conversation.sellerUnread,
  ...(forAdmin && {
    sellerId: conversation.sellerId,
    sellerName: conversation.sellerName,
    agentId: conversation.agentId,
    agentName: conversation.agentName,
    waitingForAgent: conversation.status === 'OPEN' && conversation.lastSender === 'SELLER',
  }),
  // internal notes (transfers) are for agents only
  ...(messages && { messages: messages.filter((message) => forAdmin || message.senderType !== 'SYSTEM').map(toMessageDto) }),
});

const hint = (conversation) => {
  const payload = { conversationId: String(conversation._id), at: new Date().toISOString() };
  emitTo(rooms.seller(conversation.sellerId), 'sellerChat:changed', payload);
  emitTo(rooms.admin, 'sellerChat:changed', payload);
};

const messagesOf = (conversation) => SellerChatMessage.find({ conversationId: conversation._id }).sort({ _id: 1 }).lean();

/** Checks and de-duplicates what a sender wants to post: some text or at least one of their own photos. */
function cleanContent(senderId, { body = '', attachments = [] }) {
  const photos = [...new Set(attachments)];
  if (!body.trim() && !photos.length) throw new ValidationError('Write a message or add a photo.', { body: ['Write a message or add a photo.'] });
  if (photos.length > MAX_ATTACHMENTS || !photos.every((key) => ownAttachment(senderId, key))) throw new AppError({ code: 'ATTACHMENT_INVALID', status: 422, message: 'One or more photos are invalid. Upload them again.' });
  return { body: body.trim(), attachments: photos };
}

/** Saves one message and moves the conversation's summary line. The update only matches an OPEN chat, so a chat closed meanwhile rejects the send. */
async function append(conversation, senderType, senderId, content, { claim = null } = {}) {
  // Seller photo uploads land under the seller account's folder (not the uploading user's), since owner and staff share one chat.
  const { body, attachments } = cleanContent(senderType === 'SELLER' ? conversation.sellerId : senderId, content);
  const unread = senderType === 'SELLER' ? 'agentUnread' : 'sellerUnread';
  const filter = { _id: conversation._id, status: 'OPEN' };
  const updated = await SellerChatConversation.findOneAndUpdate(
    filter,
    {
      $set: { lastMessageAt: new Date(), lastMessagePreview: body.slice(0, 120) || PHOTO_PREVIEW, lastSender: senderType },
      $inc: { [unread]: 1 },
    },
    { new: true },
  );
  if (!updated) throw new AppError({ code: 'CHAT_CLOSED', status: 409, message: 'This chat has ended.' });
  await SellerChatMessage.create({ conversationId: conversation._id, senderType, senderId, body, attachments });
  // the first agent to reply takes an unclaimed chat; later repliers do not steal it from whoever has it
  if (claim && !updated.agentId) {
    const claimed = await SellerChatConversation.findOneAndUpdate({ _id: conversation._id, agentId: null }, { $set: claim }, { new: true });
    if (claimed) Object.assign(updated, claim);
  }
  hint(updated);
  return updated;
}

// ---------- seller ----------

/** The seller's current open chat with its messages, or null when they have none. */
export async function getMyChat(sellerId) {
  const conversation = await SellerChatConversation.findOne({ sellerId: String(sellerId), status: 'OPEN' }).lean();
  return conversation && toConversationDto(conversation, { messages: await messagesOf(conversation) });
}

/** Any of the seller's own chats, open or ended, as a read-only transcript. */
export async function getMyChatById(sellerId, id) {
  const conversation = await SellerChatConversation.findOne({ _id: id, sellerId: String(sellerId) }).lean();
  if (!conversation) throw new NotFoundError('That chat was not found.');
  return toConversationDto(conversation, { messages: await messagesOf(conversation) });
}

/** Past and current chats, newest first. */
export async function listMyChats(sellerId, { cursor, limit }) {
  const filter = { sellerId: String(sellerId), ...(cursor && { _id: { $lt: cursor } }) };
  const rows = await SellerChatConversation.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const items = rows.slice(0, limit);
  return { items: items.map((row) => toConversationDto(row)), nextCursor: rows.length > limit ? String(items.at(-1)._id) : null };
}

/** Someone at the seller opened the chat: the seller's unread count goes to zero. */
export async function markMyChatRead(sellerId) {
  await SellerChatConversation.updateOne({ sellerId: String(sellerId), status: 'OPEN', sellerUnread: { $gt: 0 } }, { $set: { sellerUnread: 0 } });
  return getMyChat(sellerId);
}

/** Sends a message from the seller account (owner or staff), starting a chat if none is open. */
export async function sendSellerMessage(sellerId, senderUserId, { body, attachments, orderId = null }) {
  const id = String(sellerId);
  let conversation = await SellerChatConversation.findOne({ sellerId: id, status: 'OPEN' });
  if (!conversation) {
    cleanContent(id, { body, attachments }); // reject a bad first message before creating an empty chat
    const summary = (await getSellerSummaries([id])).get(id);
    conversation = await SellerChatConversation.create({
      sellerId: id,
      sellerName: summary?.name || 'Seller',
      orderId,
      lastMessageAt: new Date(),
      lastSender: 'SELLER',
    });
  }
  await append(conversation, 'SELLER', String(senderUserId), { body, attachments });
  return getMyChat(id);
}

// ---------- admin ----------

const agentLabel = async (agentId) => {
  const user = await User.findById(agentId, 'name email').lean();
  return user?.name || user?.email || 'Agent';
};

export async function listChatsForAdmin({ status }) {
  const rows = await SellerChatConversation.find({ status }).sort({ lastMessageAt: -1 }).limit(200).lean();
  return rows.map((row) => toConversationDto(row, { forAdmin: true }));
}

async function loadConversation(id) {
  const conversation = await SellerChatConversation.findById(id);
  if (!conversation) throw new NotFoundError('That chat was not found.');
  return conversation;
}

export async function getChatForAdmin(id) {
  const conversation = await loadConversation(id);
  return toConversationDto(conversation, { forAdmin: true, messages: await messagesOf(conversation) });
}

/** An agent opened the chat: its unread count goes to zero. */
export async function markChatReadByAgent(id) {
  await SellerChatConversation.updateOne({ _id: id, agentUnread: { $gt: 0 } }, { $set: { agentUnread: 0 } });
  return getChatForAdmin(id);
}

export async function replyAsAgent(id, content, agentId) {
  const claim = { agentId: String(agentId), agentName: await agentLabel(agentId) };
  const conversation = await append(await loadConversation(id), 'AGENT', String(agentId), content, { claim });
  const sellerEmail = await getSellerOwnerEmail(conversation.sellerId);
  notify({
    to: { type: 'SELLER', id: conversation.sellerId },
    category: 'SUPPORT',
    title: 'New reply from Arise Seller Support',
    body: conversation.lastMessagePreview,
    key: `seller-chat:${conversation._id}:${conversation.lastMessageAt.getTime()}`,
    target: { type: 'CHAT', entityId: String(conversation._id) },
    email: sellerEmail ? { to: sellerEmail, subject: 'New reply from Arise Seller Support', text: conversation.lastMessagePreview, html: `<p>${conversation.lastMessagePreview}</p>` } : null,
  });
  return getChatForAdmin(id);
}

/** Admins who can take a seller chat: anyone holding support.sellerchat.handle (or every permission). */
export async function listChatAgents() {
  const users = await User.find({ role: 'ADMIN', status: 'ACTIVE', permissions: { $in: ['*', 'support.sellerchat.handle'] } }, 'name email').lean();
  return users.map((user) => ({ id: String(user._id), name: user.name || user.email }));
}

/** Hands an open chat to another agent, leaving an internal note in the thread. */
export async function transferChat(id, toAgentId, actorId) {
  const target = (await listChatAgents()).find((agent) => agent.id === String(toAgentId));
  if (!target) throw new ValidationError('Choose an agent who handles seller chats.', { agentId: ['Choose an agent who handles seller chats.'] });
  const conversation = await SellerChatConversation.findOneAndUpdate({ _id: id, status: 'OPEN' }, { $set: { agentId: target.id, agentName: target.name } });
  if (!conversation) throw new NotFoundError('That chat was not found or has already ended.');
  await SellerChatMessage.create({ conversationId: conversation._id, senderType: 'SYSTEM', senderId: String(actorId), body: `${await agentLabel(actorId)} transferred this chat to ${target.name}.` });
  hint(conversation);
  return getChatForAdmin(id);
}

export async function closeChat(id) {
  const conversation = await SellerChatConversation.findOneAndUpdate({ _id: id, status: 'OPEN' }, { $set: { status: 'CLOSED', closedAt: new Date() } }, { new: true });
  if (!conversation) throw new NotFoundError('That chat was not found or has already ended.');
  hint(conversation);
  return getChatForAdmin(id);
}

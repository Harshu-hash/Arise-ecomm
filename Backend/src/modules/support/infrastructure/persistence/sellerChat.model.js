import mongoose from 'mongoose';

// One live-chat conversation per seller at a time: OPEN until an agent closes it, after which the seller's next message
// starts a new one. Any user of the seller account (owner or staff) can read and send into it; it is the seller's, not a
// particular staff member's. Mirrors chat.model.js (customer support) with sellerId in place of customerId.
const conversationSchema = new mongoose.Schema(
  {
    sellerId: { type: String, required: true, immutable: true },
    sellerName: { type: String, required: true, immutable: true },
    orderId: { type: String, default: null }, // the order the seller opened the chat about, if any
    status: { type: String, enum: ['OPEN', 'CLOSED'], default: 'OPEN' },
    agentId: { type: String, default: null }, // the admin handling it (first to reply, or whoever it was transferred to); null = unclaimed
    agentName: { type: String, default: null },
    sellerUnread: { type: Number, default: 0 }, // agent messages the seller has not opened yet
    agentUnread: { type: Number, default: 0 }, // seller messages no agent has opened yet
    lastMessageAt: { type: Date, required: true },
    lastMessagePreview: { type: String, default: '' },
    lastSender: { type: String, enum: ['SELLER', 'AGENT'], required: true },
    closedAt: { type: Date, default: null },
  },
  { collection: 'seller_chat_conversations', timestamps: true, versionKey: false },
);
conversationSchema.index({ sellerId: 1, status: 1 });
conversationSchema.index({ status: 1, lastMessageAt: -1 });

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
    senderType: { type: String, enum: ['SELLER', 'AGENT', 'SYSTEM'], required: true, immutable: true }, // SYSTEM = internal notes such as transfers; never shown to the seller
    senderId: { type: String, required: true, immutable: true }, // the seller's own user id (owner or staff) for SELLER messages
    body: { type: String, trim: true, default: '', maxlength: 2000, immutable: true },
    attachments: { type: [String], default: [], immutable: true }, // private storage keys of photos
  },
  { collection: 'seller_chat_messages', timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
messageSchema.index({ conversationId: 1, _id: 1 });

export const SellerChatConversation = mongoose.models.SellerChatConversation ?? mongoose.model('SellerChatConversation', conversationSchema);
export const SellerChatMessage = mongoose.models.SellerChatMessage ?? mongoose.model('SellerChatMessage', messageSchema);

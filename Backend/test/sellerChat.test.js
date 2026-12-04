// Seller <-> admin support chat: same shape as customer live chat (chat.test.js), but owner + staff share one chat
// for the seller account, and a separate permission (support.sellerchat.handle) gates the admin side.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, before } from 'node:test';
import mongoose from 'mongoose';

Object.assign(process.env, {
  NODE_ENV: 'test',
  DISABLE_INFRASTRUCTURE: 'true',
  JWT_ACCESS_SECRET: 'a'.repeat(48),
  JWT_REFRESH_SECRET: 'b'.repeat(48),
  DATA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  UPLOAD_DIR: mkdtempSync(join(tmpdir(), 'arise-seller-chat-')),
});
process.on('exit', () => rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true }));

const uri = process.env.TEST_MONGODB_URI;
const opts = { skip: !uri && 'set TEST_MONGODB_URI to run' };

before(async () => { if (uri) await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, autoIndex: true }); });
after(async () => {
  if (uri) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test('seller chat: owner and staff share one chat, agent replies, permissions and claiming hold', opts, async (t) => {
  const { createApp } = await import('../src/app/app.js');
  const { signAccessToken } = await import('../src/shared/utils/jwt.js');
  const { User } = await import('../src/modules/identity/infrastructure/persistence/user.model.js');
  const { Seller } = await import('../src/modules/identity/infrastructure/persistence/seller.model.js');
  await User.init();

  const server = createServer(createApp()).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const seller = await Seller.create({ storeName: 'Rao Crafts', status: 'APPROVED', location: { pincode: '380015', address: '1 Road', city: 'Ahmedabad', state: 'Gujarat' } });
  const sellerId = String(seller._id);
  const owner = await User.create({ role: 'SELLER', sellerId, email: 'owner@seller.test', passwordHash: 'x', status: 'ACTIVE', name: 'Owner' });
  const staff = await User.create({ role: 'SELLER_STAFF', sellerId, email: 'staff@seller.test', passwordHash: 'x', status: 'ACTIVE', name: 'Staff' });
  const admin = await User.create({ role: 'ADMIN', email: 'agent@arise.test', passwordHash: 'x', status: 'ACTIVE', permissions: ['support.sellerchat.handle'] });
  const customerSideAdmin = await User.create({ role: 'ADMIN', email: 'other@arise.test', passwordHash: 'x', status: 'ACTIVE', permissions: ['support.chat.handle'] }); // handles customer chat, not seller chat

  const call = async (token, method, path, body) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, body: await response.json() };
  };
  const asOwner = (...args) => call(signAccessToken({ sub: String(owner._id), role: 'SELLER', sellerId }), ...args);
  const asStaff = (...args) => call(signAccessToken({ sub: String(staff._id), role: 'SELLER_STAFF', sellerId }), ...args);
  const asAdmin = (...args) => call(signAccessToken({ sub: String(admin._id), role: 'ADMIN' }), ...args);

  // no chat yet -> null; first message opens one; blank text is rejected
  assert.equal((await asOwner('GET', '/seller/v1/support/chat')).body.data, null);
  assert.equal((await asOwner('POST', '/seller/v1/support/chat/messages', { body: '   ' })).status, 422);
  const first = (await asOwner('POST', '/seller/v1/support/chat/messages', { body: 'Our payout is delayed' })).body.data;
  assert.deepEqual([first.status, first.messages.length, first.messages[0].authorType], ['OPEN', 1, 'SELLER']);

  // staff shares the same open chat as the owner
  const staffView = (await asStaff('GET', '/seller/v1/support/chat')).body.data;
  assert.equal(staffView.id, first.id);
  assert.equal((await asStaff('POST', '/seller/v1/support/chat/messages', { body: 'Adding detail' })).body.data.id, first.id);

  // the agent inbox needs support.sellerchat.handle specifically, not the customer-chat permission
  assert.equal((await call(signAccessToken({ sub: String(customerSideAdmin._id), role: 'ADMIN' }), 'GET', '/admin/v1/seller-chats')).status, 403);
  assert.equal((await call(signAccessToken({ sub: String(owner._id), role: 'SELLER', sellerId }), 'GET', '/admin/v1/seller-chats')).status, 403);
  const inbox = (await asAdmin('GET', '/admin/v1/seller-chats')).body.data;
  assert.deepEqual([inbox.length, inbox[0].sellerName, inbox[0].waitingForAgent], [1, 'Rao Crafts', true]);

  // the agent replies: seller side sees it as "Arise Seller Support"
  const replied = (await asAdmin('POST', `/admin/v1/seller-chats/${first.id}/messages`, { body: 'Looking into it.' })).body.data;
  assert.equal(replied.waitingForAgent, false);
  const mine = (await asOwner('GET', '/seller/v1/support/chat')).body.data;
  assert.deepEqual(mine.messages.map((message) => message.authorDisplayName), ['You', 'You', 'Arise Seller Support']);
  assert.equal(mine.unreadCount, 1);
  assert.equal((await asOwner('POST', '/seller/v1/support/chat/read')).body.data.unreadCount, 0);

  // photos: stored under the seller ACCOUNT's folder (owner and staff share it), not the uploading user's; an agent's own photo is under their own id
  const uuid = (n) => `0b0c0d0e-0000-4000-8000-00000000000${n}`;
  const sellerPhoto = `private/chat/${sellerId}/${uuid(1)}.jpg`;
  const staffOwnFolderPhoto = `private/chat/${staff._id}/${uuid(1)}.jpg`;
  assert.equal((await asStaff('POST', '/seller/v1/support/chat/messages', { attachments: [staffOwnFolderPhoto] })).body.error.code, 'ATTACHMENT_INVALID');
  const withPhoto = (await asOwner('POST', '/seller/v1/support/chat/messages', { attachments: [sellerPhoto] })).body.data;
  assert.match(withPhoto.messages.at(-1).attachments[0].url, /token=/);
  const agentPhoto = `private/chat/${admin._id}/${uuid(1)}.jpg`;
  const agentReplyWithPhoto = (await asAdmin('POST', `/admin/v1/seller-chats/${first.id}/messages`, { attachments: [agentPhoto] })).body.data;
  assert.match(agentReplyWithPhoto.messages.at(-1).attachments[0].url, /token=/);

  // closing ends it: the next message starts a new chat
  assert.equal((await asAdmin('POST', `/admin/v1/seller-chats/${first.id}/close`)).body.data.status, 'CLOSED');
  assert.equal((await asAdmin('POST', `/admin/v1/seller-chats/${first.id}/messages`, { body: 'late' })).body.error.code, 'CHAT_CLOSED');
  assert.equal((await asOwner('GET', '/seller/v1/support/chat')).body.data, null);
});

import { createAdapter } from '@socket.io/redis-adapter';
import { Emitter } from '@socket.io/redis-emitter';
import { Server } from 'socket.io';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { redis } from '../../config/redis.js';
import { ROLES } from '../../shared/constants/roles.js';
import { verifyAccessToken } from '../../shared/utils/jwt.js';

let io;
let subscriber;
let emitter;

export const rooms = Object.freeze({
  user: (userId) => `user:${userId}`,
  seller: (sellerId) => `seller:${sellerId}`,
  admin: 'admin',
  public: 'public', // every connected app, signed in or not: catalog-wide "refetch" hints only
});

// Rooms are derived from the verified JWT only; clients can never ask to join a room.
function roomsFor(claims) {
  if (!claims) return [rooms.public];
  const { sub, role, sellerId } = claims;
  const joined = [rooms.public, rooms.user(sub)];
  if ((role === ROLES.SELLER || role === ROLES.SELLER_STAFF) && sellerId) joined.push(rooms.seller(sellerId));
  if (role === ROLES.ADMIN) joined.push(rooms.admin);
  return joined;
}

// socket.handshake.address is the proxy hop, so honour TRUST_PROXY the same way Express does.
function clientIp(socket) {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (env.TRUST_PROXY > 0 && forwarded) {
    const hops = String(forwarded).split(',').map((hop) => hop.trim());
    return hops.at(-env.TRUST_PROXY) ?? hops[0];
  }
  return socket.handshake.address;
}

// Per-IP connection-attempt limit (Redis-backed, fails open). Without Redis there is no shared counter, so it is skipped.
async function connectionRateLimit(socket, next) {
  if (!redis) return next();
  try {
    const key = `rl:socket:${clientIp(socket)}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, 60);
    return next(count > env.SOCKET_CONNECT_LIMIT ? new Error('RATE_LIMITED') : undefined);
  } catch {
    return next();
  }
}

export function createSocketServer(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.corsOrigins, credentials: true },
    transports: ['websocket', 'polling'],
    maxHttpBufferSize: 16 * 1024,
    connectTimeout: 10_000,
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  // Mandatory with multiple API replicas so emits reach sockets on every instance.
  if (redis) {
    subscriber = redis.duplicate();
    subscriber.on('error', (error) => logger.error({ err: error }, 'Redis subscriber error'));
    io.adapter(createAdapter(redis, subscriber));
  }

  io.use(connectionRateLimit);
  io.use((socket, next) => {
    try {
      // No token at all = an anonymous shopper (public room only); a token that is present must be valid.
      const token = socket.handshake.auth?.token;
      socket.data.claims = token ? verifyAccessToken(token) : null;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(roomsFor(socket.data.claims));
    // Sent on every (re)connect: clients must refetch durable resources, since missed events are not replayed.
    socket.emit('session:ready', { serverTime: new Date().toISOString() });
    // Typing hint for live chat. The only event clients may send; it carries no data we trust: a customer's goes to the
    // admins, an admin's goes to the named customer's own room. Dropped if sent more than once a second.
    socket.on('chat:typing', (payload) => {
      const claims = socket.data.claims;
      if (!claims || Date.now() - (socket.data.lastTyping ?? 0) < 1000) return;
      socket.data.lastTyping = Date.now();
      if (claims.role === ROLES.CUSTOMER) emitTo(rooms.admin, 'chat:typing', { customerId: claims.sub });
      else if (claims.role === ROLES.ADMIN && /^[\w-]{1,64}$/.test(payload?.customerId ?? '')) emitTo(rooms.user(payload.customerId), 'chat:typing', {});
    });
    // Same typing hint, for the seller<->admin chat: a seller's goes to the admins, an admin's goes to the named seller's room.
    socket.on('sellerChat:typing', (payload) => {
      const claims = socket.data.claims;
      if (!claims || Date.now() - (socket.data.lastSellerTyping ?? 0) < 1000) return;
      socket.data.lastSellerTyping = Date.now();
      if ((claims.role === ROLES.SELLER || claims.role === ROLES.SELLER_STAFF) && claims.sellerId) emitTo(rooms.admin, 'sellerChat:typing', { sellerId: claims.sellerId });
      else if (claims.role === ROLES.ADMIN && /^[\w-]{1,64}$/.test(payload?.sellerId ?? '')) emitTo(rooms.seller(payload.sellerId), 'sellerChat:typing', {});
    });
    socket.on('error', (err) => logger.warn({ err }, 'Socket error'));
  });

  return io;
}

// Small invalidation/status hints after a durable commit; clients refetch the truth over HTTP.
// In the worker/outbox processes there is no Server, so publish through Redis to the API replicas instead.
export function emitTo(room, event, payload) {
  if (io) return io.to(room).emit(event, payload);
  if (!redis) return undefined;
  emitter ??= new Emitter(redis);
  return emitter.to(room).emit(event, payload);
}

export const socketConnectionCount = () => io?.engine.clientsCount ?? 0;

export async function closeSocketServer() {
  if (io) await io.close();
  if (subscriber && subscriber.status !== 'end') await subscriber.quit().catch(() => undefined);
}

const crypto = require('node:crypto');
const { config } = require('./config');

const memory = globalThis.__officialXandyAirtimeMemory || {
  values: new Map(),
  locks: new Map()
};
globalThis.__officialXandyAirtimeMemory = memory;

function ensureStorage() {
  if (config.isProduction && !config.hasRedis) {
    throw new Error('Persistent Redis storage is required in production. Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.');
  }
}

async function redisCommand(command) {
  const response = await fetch(config.redisUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.redisToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error) {
    throw new Error(body.error || `Redis request failed with ${response.status}`);
  }
  return body.result;
}

function pruneMemory(key) {
  const entry = memory.values.get(key);
  if (entry && entry.expiresAt && entry.expiresAt <= Date.now()) {
    memory.values.delete(key);
    return null;
  }
  return entry || null;
}

async function get(key) {
  ensureStorage();
  if (config.hasRedis) return redisCommand(['GET', key]);
  const entry = pruneMemory(key);
  return entry ? entry.value : null;
}

async function set(key, value, ttlSeconds) {
  ensureStorage();
  if (config.hasRedis) {
    const command = ['SET', key, value];
    if (ttlSeconds) command.push('EX', String(ttlSeconds));
    await redisCommand(command);
    return true;
  }

  memory.values.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : 0
  });
  return true;
}

async function getJson(key) {
  const value = await get(key);
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error(`Invalid JSON stored for ${key}`);
  }
}

async function setJson(key, value, ttlSeconds) {
  return set(key, JSON.stringify(value), ttlSeconds);
}

async function remove(key) {
  ensureStorage();
  if (config.hasRedis) {
    await redisCommand(['DEL', key]);
    return;
  }
  memory.values.delete(key);
}

async function acquireLock(key, ttlSeconds = 120) {
  ensureStorage();
  const token = crypto.randomUUID();
  if (config.hasRedis) {
    const result = await redisCommand(['SET', key, token, 'NX', 'EX', String(ttlSeconds)]);
    return result === 'OK' ? token : null;
  }

  const current = memory.locks.get(key);
  if (current && current.expiresAt > Date.now()) return null;
  memory.locks.set(key, { token, expiresAt: Date.now() + ttlSeconds * 1000 });
  return token;
}

async function releaseLock(key, token) {
  ensureStorage();
  if (!token) return;
  if (config.hasRedis) {
    const script = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
    await redisCommand(['EVAL', script, '1', key, token]);
    return;
  }

  const current = memory.locks.get(key);
  if (current && current.token === token) memory.locks.delete(key);
}

module.exports = {
  get,
  set,
  getJson,
  setJson,
  remove,
  acquireLock,
  releaseLock
};

/**
 * Tiny document store with one interface and three backends.
 *
 *   SUPABASE_URL + SUPABASE_SERVICE_KEY  → Postgres via Supabase REST (production)
 *   BOT_STORE_FILE=/tmp/bot.json         → JSON file (local dev)
 *   otherwise                            → in-memory (tests, cold-start warn)
 *
 * Keep the surface small so swapping in Redis/KV later is a 40-line job:
 *   store.get(key)          → parsed value | null
 *   store.set(key, value)   → void
 *   store.update(key, fn)   → fn receives current value, returns next value
 *   store.list(prefix)      → { [key]: value }
 *
 * Concurrency note: update() is a read-modify-write with a per-instance
 * mutex. Two lambdas writing the same key in the same millisecond could
 * race; every key here is per-chat or per-order, so collisions are
 * practically impossible for a single-owner store.
 */

const fs = require("node:fs/promises");
const path = require("node:path");

const mem = new Map();
const locks = new Map();

async function withLock(key, fn) {
  const prev = locks.get(key) || Promise.resolve();
  let release;
  const next = new Promise((r) => (release = r));
  locks.set(key, prev.then(() => next));
  try {
    await prev;
    return await fn();
  } finally {
    release();
    if (locks.get(key) === next) locks.delete(key);
  }
}

/* ----------------------------- memory ----------------------------- */
function memoryStore() {
  return {
    kind: "memory",
    async get(key) {
      return mem.has(key) ? JSON.parse(mem.get(key)) : null;
    },
    async set(key, value) {
      mem.set(key, JSON.stringify(value));
    },
    async update(key, fn) {
      return withLock(key, async () => {
        const cur = mem.has(key) ? JSON.parse(mem.get(key)) : null;
        const next = await fn(cur);
        mem.set(key, JSON.stringify(next));
        return next;
      });
    },
    async list(prefix) {
      const out = {};
      for (const [k, v] of mem) if (k.startsWith(prefix)) out[k] = JSON.parse(v);
      return out;
    },
  };
}

/* ------------------------------ file ------------------------------ */
function fileStore(file) {
  let cache = null;
  let cacheMtime = 0;

  async function load() {
    try {
      const stat = await fs.stat(file);
      if (cache && stat.mtimeMs === cacheMtime) return cache;
      const raw = await fs.readFile(file, "utf8");
      cache = JSON.parse(raw || "{}");
      cacheMtime = stat.mtimeMs;
      return cache;
    } catch {
      cache = {};
      return cache;
    }
  }
  async function save() {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(cache, null, 2));
    const stat = await fs.stat(file);
    cacheMtime = stat.mtimeMs;
  }

  const base = {
    kind: "file",
    async get(key) {
      const db = await load();
      return db[key] ?? null;
    },
    async set(key, value) {
      const db = await load();
      db[key] = value;
      await save();
    },
    async update(key, fn) {
      return withLock(key, async () => {
        const db = await load();
        const next = await fn(db[key] ?? null);
        db[key] = next;
        await save();
        return next;
      });
    },
    async list(prefix) {
      const db = await load();
      const out = {};
      for (const k of Object.keys(db)) if (k.startsWith(prefix)) out[k] = db[k];
      return out;
    },
  };
  return base;
}

/* ---------------------------- supabase ---------------------------- */
function supabaseStore(url, key) {
  const base = url.replace(/\/$/, ""); // https://xyz.supabase.co  (no /rest/v1 needed)
  const endpoint = `${base}/rest/v1/kv`;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=representation",
  };

  async function fetchOne(k) {
    const res = await fetch(`${endpoint}?key=eq.${encodeURIComponent(k)}&select=value`, {
      headers,
    });
    if (!res.ok) throw new Error(`supabase read ${res.status}: ${await res.text()}`);
    const rows = await res.json();
    return rows.length ? rows[0].value : null;
  }

  async function upsert(k, value) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ key: k, value }),
    });
    if (!res.ok) throw new Error(`supabase write ${res.status}: ${await res.text()}`);
  }

  return {
    kind: "supabase",
    get: fetchOne,
    set: upsert,
    async update(k, fn) {
      return withLock(k, async () => {
        const next = await fn(await fetchOne(k));
        await upsert(k, next);
        return next;
      });
    },
    async list(prefix) {
      const res = await fetch(
        `${endpoint}?key=like.${encodeURIComponent(prefix)}*&select=key,value`,
        { headers }
      );
      if (!res.ok) throw new Error(`supabase list ${res.status}: ${await res.text()}`);
      const rows = await res.json();
      const out = {};
      for (const r of rows) out[r.key] = r.value;
      return out;
    },
  };
}

function createStore(env = process.env) {
  const url = (env.SUPABASE_URL || "").trim().replace(/\/rest\/v1\/?$/, "");
  const key = (env.SUPABASE_SERVICE_KEY || "").trim();
  if (url && key) return supabaseStore(url, key);
  if (env.BOT_STORE_FILE) return fileStore(env.BOT_STORE_FILE);
  return memoryStore();
}

module.exports = { createStore };

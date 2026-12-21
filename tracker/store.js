// Reads and writes one JSON file in a private GitHub repository.
// This page holds no data. The access key is typed in by the owner and stays in this browser.
const OWNER = 'KristenMeng', REPO = 'submission-tracker', FILE = 'data.json';
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}`;
const KEY = 'tracker-key', NAMES = ['venues', 'dates', 'papers', 'kit', 'meta'];

const savedKey = {
  get() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } },
  set(v) { try { localStorage.setItem(KEY, v); return true; } catch { return false; } },
  clear() { try { localStorage.removeItem(KEY); } catch {} },
};

const encode = o => {
  const bytes = new TextEncoder().encode(JSON.stringify(o, null, 1) + '\n');
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};
const decode = b64 => {
  const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0))));
  if (!o || typeof o !== 'object' || !NAMES.slice(0, 4).every(n => o[n] && typeof o[n] === 'object')) throw { code: 'bad_file' };
  return o;
};

async function call(key, init = {}) {
  let r;
  try {
    r = await fetch(API, { cache: 'no-store', ...init, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + key } });
  } catch { throw { code: 'offline' }; }
  if (r.ok) return r.json();
  if (r.status === 401) throw { code: 'bad_key' };
  if (r.status === 409 || r.status === 422) throw { code: 'conflict' };
  if (r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0')) throw { code: 'busy' };
  if (r.status === 403) throw { code: 'no_write' };
  if (r.status === 404) throw { code: init.method ? 'no_write' : 'not_found' };
  throw { code: 'server' };
}

async function openStore(key) {
  let sha, data;
  const load = async () => { const f = await call(key); const next = decode(f.content); const changed = f.sha !== sha; sha = f.sha; data = next; return changed; };
  await load();
  return {
    each: fn => NAMES.forEach(n => fn(n, Object.entries(data[n] || {}))),
    // Fetch again. Returns true when another device has changed the file.
    refresh: load,
    // ops: [['venues/id', {...} or null], ...], saved together as one commit.
    // If another device saved first, load its version and apply these ops on top.
    async save(ops) {
      for (let tries = 0, merged = false; ; tries++) {
        const next = structuredClone(data);
        for (const [path, value] of ops) {
          const [n, id] = path.split('/');
          next[n] ??= {};
          if (value === null) delete next[n][id]; else next[n][id] = value;
        }
        try {
          const r = await call(key, { method: 'PUT', body: JSON.stringify({ message: '更新 ' + ops.map(o => o[0]).join('、').slice(0, 120), content: encode(next), sha }) });
          sha = r.content.sha; data = next;
          return merged;
        } catch (e) {
          if (e.code !== 'conflict' || tries >= 3) throw e;
          await new Promise(f => setTimeout(f, 400 * (tries + 1)));
          await load(); merged = true;
        }
      }
    },
  };
}

// Kho dữ liệu trong Postgres của HubPi (schema daomay), thay cho du-lieu/nguoi-choi.json: sao lưu database là có luôn game.
// Mỗi người chơi một dòng, chỉ ghi dòng đã đổi. Ghi hỏng thì giữ lại trong bộ nhớ và ghi lại, không bỏ mất.
const { Pool, Client } = require('pg');
const crypto = require('crypto');

const LOCK = 88008787; // chỉ một máy chủ game được ghi vào cùng database
const RETRY = 5000;
const md5 = (s) => crypto.createHash('md5').update(s).digest('base64');

module.exports = async function open(url, log = console) {
  const holder = { client: null };
  async function hold() {
    const c = new Client({ connectionString: url });
    c.on('error', () => {});
    await c.connect();
    const { rows } = await c.query('SELECT pg_try_advisory_lock($1) AS ok', [LOCK]);
    if (!rows[0].ok) { await c.end(); throw Object.assign(new Error('Đã có một máy chủ Đảo Mây khác dùng database này'), { taken: true }); }
    holder.client = c;
    c.on('end', regain);
  }
  // Database khởi động lại thì mất khóa: xin lại, có máy chủ khác giữ thì dừng để không ghi đè nhau.
  async function regain() {
    if (holder.closed) return;
    holder.client = null;
    try { await hold(); } catch (e) { if (e.taken) { log.error(e.message); process.exit(1); } setTimeout(regain, RETRY); }
  }
  await hold();

  const pool = new Pool({ connectionString: url, max: 2 });
  pool.on('error', (e) => log.error('Kết nối database bị ngắt:', e.message));
  await pool.query(`
    CREATE SCHEMA IF NOT EXISTS daomay;
    CREATE TABLE IF NOT EXISTS daomay.v1_nguoi_choi (id text PRIMARY KEY, uid bigint UNIQUE, data json NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS daomay.v1_so (khoa text PRIMARY KEY, data json NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS daomay.v1_so_cai (n bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, id text NOT NULL, luc timestamptz NOT NULL, data json NOT NULL);
    CREATE INDEX IF NOT EXISTS v1_so_cai_id ON daomay.v1_so_cai (id, n DESC);`);

  const seen = new Map(); // id -> dấu của bản đã xếp hàng ghi
  let waiting = { players: new Map(), book: null, lines: [] }, job = null;

  async function load() {
    const players = {};
    for (const r of (await pool.query('SELECT id, data::text AS data FROM daomay.v1_nguoi_choi')).rows) { players[r.id] = JSON.parse(r.data); seen.set(r.id, md5(r.data)); }
    const b = (await pool.query("SELECT data::text AS data FROM daomay.v1_so WHERE khoa = 'book'")).rows[0];
    return { players, book: b ? JSON.parse(b.data) : { next: 0, orders: [] } };
  }

  async function flush() {
    const w = waiting; waiting = { players: new Map(), book: null, lines: [] };
    if (!w.players.size && !w.book && !w.lines.length) return;
    let c;
    try {
      c = await pool.connect();
      await c.query('BEGIN');
      const ids = [...w.players.keys()];
      for (let i = 0; i < ids.length; i += 200) {
        const part = ids.slice(i, i + 200);
        await c.query(`INSERT INTO daomay.v1_nguoi_choi (id, uid, data) SELECT * FROM unnest($1::text[], $2::bigint[], $3::json[])
          ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`, [part, part.map((id) => w.players.get(id).uid), part.map((id) => w.players.get(id).json)]);
      }
      if (w.book) await c.query("INSERT INTO daomay.v1_so (khoa, data) VALUES ('book', $1::json) ON CONFLICT (khoa) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [w.book]);
      if (w.lines.length) await c.query("INSERT INTO daomay.v1_so_cai (id, luc, data) SELECT x::json->>'id', to_timestamp((x::json->>'at')::double precision / 1000), x::json FROM unnest($1::text[]) x", [w.lines]);
      await c.query('COMMIT');
      c.release();
    } catch (e) {
      if (c) c.release(e); // bỏ kết nối hỏng, giao dịch dở tự hủy
      // Trả lại hàng chờ; bản mới hơn (nếu có) được giữ
      for (const [id, x] of w.players) if (!waiting.players.has(id)) waiting.players.set(id, x);
      waiting.book = waiting.book || w.book;
      waiting.lines = w.lines.concat(waiting.lines);
      throw e;
    }
  }

  // Chụp dữ liệu ngay lúc gọi, ghi lần lượt. Trả về khi đã ghi xong.
  function save(players, book, lines) {
    for (const [id, p] of Object.entries(players)) {
      const json = JSON.stringify(p), mark = md5(json);
      if (seen.get(id) === mark) continue;
      seen.set(id, mark);
      waiting.players.set(id, { uid: p.uid || null, json });
    }
    waiting.book = JSON.stringify(book);
    for (const l of lines) waiting.lines.push(l);
    return drain();
  }
  function drain() {
    if (!job) job = (async () => { while (waiting.players.size || waiting.book || waiting.lines.length) await flush(); })()
      .catch((e) => { log.error('Chưa ghi được dữ liệu, sẽ thử lại:', e.message); setTimeout(drain, RETRY).unref(); })
      .finally(() => { job = null; });
    return job;
  }
  async function close() { holder.closed = true; await pool.end().catch(() => {}); if (holder.client) await holder.client.end().catch(() => {}); }
  return { load, save, close };
};

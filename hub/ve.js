// Tài khoản HubPi: đổi vé do HubPi ký (sống 60 giây) lấy phiên chơi 12 giờ. Phiên cũng là chuỗi có chữ ký nên máy chủ
// khởi động lại không ai phải vào lại, và một người mở được trên nhiều máy.
const crypto = require('crypto');
const HOURS = 12;

module.exports = (secret, now = Date.now) => {
  const sign = (kind, body) => crypto.createHmac('sha256', secret).update(`${kind}:${body}`).digest('hex');
  const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
  function read(kind, raw) {
    if (typeof raw !== 'string') return null;
    const [body, sig, more] = raw.split('.');
    if (!body || !sig || more !== undefined || !same(sig, sign(kind, body))) return null;
    let v; try { v = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); } catch { return null; }
    return v && Number.isSafeInteger(v.uid) && v.uid > 0 && v.exp * 1000 > now() ? v : null;
  }
  return {
    ticket: (raw) => read('ticket', raw),
    session: (raw) => read('phien', raw),
    open({ uid, admin }) { const body = Buffer.from(JSON.stringify({ uid, admin: !!admin, exp: Math.floor(now() / 1000) + HOURS * 3600 })).toString('base64url'); return body + '.' + sign('phien', body); },
    isHub: (key) => same(key || '', secret),
    // Tên do người dùng HubPi đặt và hiện trên máy người khác: bỏ mọi ký tự có thể thành HTML.
    name: (raw, uid) => { const n = [...String(raw || '').replace(/[<>&"'`\\\p{C}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim(); return n.length >= 2 ? n : 'Mây ' + (1000 + uid % 9000); }
  };
};

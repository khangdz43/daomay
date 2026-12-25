// Không thao tác 5 phút thì game tự nghỉ. Máy chủ chạy trên máy này cũng tự tắt theo (TU_DUNG trong may-chu.js).
DM.idle = () => {
  const LIMIT = 5 * 60e3, PING = 20e3;
  let at = Date.now(), sent = 0, box = null, x = 0, y = 0;

  function ping() { if (at > sent) { sent = Date.now(); DM.net.ping(); } }
  function touch() {
    if (box) return;
    if (Date.now() - at >= LIMIT) return sleep(); // máy vừa ngủ dậy, đồng hồ chưa kịp chạy
    at = Date.now();
    if (at - sent > PING) ping();
  }

  function sleep() {
    const online = DM.net.online();
    DM.sleep();
    box = document.createElement('div');
    box.className = 'nap';
    box.innerHTML = '<div class="panel rest"><h2>Đảo đang nghỉ</h2><div class="muted" role="status">Bạn không thao tác 5 phút nên game đã tự dừng.</div><button class="btn-gold">Chơi tiếp</button></div>';
    const btn = box.querySelector('button');
    btn.onclick = async () => {
      btn.disabled = true;
      if (online) await DM.net.login();
      btn.disabled = false;
      if (online && !DM.net.online()) {
        box.querySelector('.muted').textContent = 'Máy chủ cũng đã tự tắt. Mở lại máy chủ rồi bấm Thử lại.';
        btn.textContent = 'Thử lại';
        return;
      }
      box.remove(); box = null;
      at = sent = Date.now();
      DM.wake();
    };
    document.body.append(box);
    btn.focus();
  }

  for (const k of ['pointerdown', 'keydown', 'wheel', 'input']) addEventListener(k, touch, { capture: true, passive: true });
  // Trình duyệt tự bắn pointermove khi hình dưới con trỏ đổi, nên chỉ tính khi con trỏ thật sự di chuyển.
  addEventListener('pointermove', (e) => { if (e.screenX === x && e.screenY === y) return; x = e.screenX; y = e.screenY; touch(); }, { capture: true, passive: true });
  setInterval(() => { if (box) return; if (Date.now() - at >= LIMIT) sleep(); else if (Date.now() - sent > PING) ping(); }, 5000);
};
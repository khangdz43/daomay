// Bộ khung: đăng ký màn hình, điều hướng theo hash, giữ state và vẽ lại.
//
// DM.screen('ten-man', {
//   title,                 tên trên tab trình duyệt
//   state: () => ({...}),  state ban đầu, tạo mới mỗi lần vào màn
//   view: (s) => html,     vẽ từ state
//   actions: { ten(ctx, arg) {} },   gọi từ data-act="ten" data-arg="..." (click) hoặc data-input="ten" (gõ chữ)
//                          data-press="ten" chạy ngay khi chạm xuống, dùng cho nút cần phản xạ
//   enter(ctx) {}          chạy sau lần vẽ đầu tiên (tùy chọn)
//   leave(ctx) {}          dọn dẹp khi rời màn (tùy chọn)
// });
(() => {
  const HOME = 'dao';
  const FRAME = { w: 390, h: 844 };
  const screens = {};
  let current = null;

  DM.refresh = () => { if (current) current.set({}); };
  DM.screen = (path, def) => { screens[path] = def; };

  // Cập nhật DOM tại chỗ thay vì thay cả cây, để không mất cú chạm, tiêu điểm và vị trí cuộn.
  // Hai phần tử có data-key khác nhau luôn được thay mới.
  function patch(oldNode, newNode) {
    if (oldNode.nodeType !== newNode.nodeType || oldNode.nodeName !== newNode.nodeName ||
        (oldNode.nodeType === 1 && oldNode.dataset.key !== newNode.dataset.key)) {
      oldNode.replaceWith(newNode);
      return;
    }
    if (oldNode.nodeType === 1 && oldNode.dataset.own && newNode.dataset.own) return; // phần tự quản lý (cảnh 3D): không đụng vào bên trong
    if (oldNode.nodeType !== 1) {
      if (oldNode.nodeValue !== newNode.nodeValue) oldNode.nodeValue = newNode.nodeValue;
      return;
    }
    for (const { name } of [...oldNode.attributes]) if (!newNode.hasAttribute(name)) oldNode.removeAttribute(name);
    for (const { name, value } of [...newNode.attributes]) if (oldNode.getAttribute(name) !== value) oldNode.setAttribute(name, value);
    if (oldNode.nodeName === 'INPUT' && oldNode.value !== newNode.value) oldNode.value = newNode.value;
    patchChildren(oldNode, newNode);
  }

  function patchChildren(oldParent, newParent) {
    const before = [...oldParent.childNodes], after = [...newParent.childNodes];
    after.forEach((node, i) => (before[i] ? patch(before[i], node) : oldParent.append(node)));
    before.slice(after.length).forEach((node) => node.remove());
  }

  function render(root, ctx) {
    const next = document.createElement('template');
    next.innerHTML = DM.page(ctx.def.view(ctx.state) + (ctx.state.lack ? DM.ui.lackSheet(ctx.state) : '') + DM.ui.guide(ctx)); // bảng mời nạp dùng chung cho mọi màn
    patchChildren(root, next.content);
    root.classList.toggle('has-strip', !!root.querySelector('.jr-strip')); root.classList.toggle('has-nav', !!root.querySelector('.nav'));
  }

  const wish = () => location.hash.replace(/^#\/?/, '').split('?')[0];
  // Chưa chọn anh hùng thì luôn về màn chọn; tính năng chưa mở thì về Đảo.
  const route = () => { const w = wish(); return DM.net.acct().needHero ? 'chon-tuong' : Object.hasOwn(screens, w) && w !== 'chon-tuong' && DM.can(w) ? w : HOME; };

  function open(root) {
    const wanted = wish(), path = route(), shut = path === HOME && Object.hasOwn(screens, wanted) && !DM.can(wanted) ? wanted : '';
    if (shut) history.replaceState(null, '', '#/' + HOME);
    if (current && current.def.leave) current.def.leave(current);

    const def = screens[path];
    const ctx = {
      def, path,
      state: def.state ? def.state() : {},
      // Nhận một phần state hoặc hàm (state) => phần state; trả về null nghĩa là không đổi.
      set(change) {
        if (current !== ctx) return;
        const part = typeof change === 'function' ? change(ctx.state) : change;
        if (!part) return;
        ctx.state = { ...ctx.state, ...part };
        render(root, ctx);
      }
    };
    current = ctx;
    document.title = 'Đảo Mây: ' + def.title;
    root.className = 'screen screen--' + path;
    root.replaceChildren();
    render(root, ctx);
    DM.sound.mood(path);
    if (def.enter) def.enter(ctx);
    if (shut) DM.ui.acts.jrLock(ctx, shut); else if (current === ctx) DM.ui.jrVisit(ctx);
  }

  function dispatch(event, attr) {
    const el = event.target.closest(`[data-${attr}]`);
    const name = el && el.dataset[attr], action = el && current && (DM.ui.acts[name] || (current.def.actions && current.def.actions[name]));
    if (action) action(current, attr === 'input' ? el.value : el.dataset.arg);
  }

  // Thiết kế vẽ trên khung 390 x 844: thu phóng cho vừa điện thoại, giữ cỡ gốc trên màn hình lớn.
  function fit() {
    const { clientWidth: w, clientHeight: h } = document.documentElement; // không dùng innerWidth: trên điện thoại nó to ra khi nội dung tràn
    const ratio = Math.min(w / FRAME.w, h / FRAME.h);
    const scale = w <= 600 ? ratio : Math.min(1, ratio);
    document.documentElement.style.setProperty('--scale', scale);
  }

  // Tạm nghỉ: rời màn đang mở (dừng nhạc, dừng trận, trả thưởng phần đã chơi) và để trống màn hình.
  DM.sleep = () => {
    if (current && current.def.leave) current.def.leave(current);
    current = null;
    document.getElementById('app').replaceChildren();
    DM.sound.rest(true);
  };
  // Đổi màn. Trong HubPi thì không thêm lịch sử, để nút Back của điện thoại thoát game đúng một lần bấm.
  DM.go = (to) => { if (DM.HUB) location.replace('#/' + to); else location.hash = '#/' + to; };

  // Trong HubPi phải có tài khoản thật từ máy chủ rồi mới mở game.
  async function enterHub(root) {
    if (window.parent === window) return location.replace('/game/dao-may'); // mở thẳng file game: về trang HubPi
    const say = (text, retry) => { root.innerHTML = `<div class="nap"><div class="panel rest"><h2>Đảo Mây</h2><div class="muted" role="status">${DM.ui.esc(text)}</div>${retry ? '<button class="btn-gold">Thử lại</button>' : ''}</div></div>`; };
    say('Đang vào đảo…');
    await DM.net.login();
    if (DM.net.online()) { root.replaceChildren(); return true; }
    say(DM.net.why(), true);
    root.querySelector('button').onclick = () => begin(root);
  }

  async function begin(root) {
    if (DM.HUB && !(await enterHub(root))) return;
    open(root);
    if (!begin.idle) { begin.idle = true; DM.idle(); }
  }

  DM.reopen = () => open(document.getElementById('app'));
  DM.wake = () => { DM.sound.rest(false); open(document.getElementById('app')); };

  // Đặt tay (điện thoại, 0,4 giây) hoặc rê chuột vào phần tử có data-tip thì hiện bảng thông số.
  function tips(root) {
    const box = document.createElement('div'); box.className = 'tip panel'; box.hidden = true; box.setAttribute('role', 'tooltip'); document.body.append(box);
    let wait = 0, over = null, held = false, from = null;
    const hide = () => { clearTimeout(wait); over = null; box.hidden = true; };
    function show(el) {
      const html = el.isConnected && DM.ui.about(el.dataset.tip); if (!html) return;
      box.innerHTML = DM.page(html); box.hidden = false;
      const b = el.getBoundingClientRect(), f = root.getBoundingClientRect(), k = f.width / FRAME.w || 1; box.style.transform = `scale(${k})`;
      const m = box.getBoundingClientRect(), x = Math.max(f.left + 8, Math.min(f.right - m.width - 8, b.left + b.width / 2 - m.width / 2)), up = b.top - m.height - 8;
      box.style.left = x + 'px'; box.style.top = (up > f.top + 4 ? up : Math.min(f.bottom - m.height - 8, b.bottom + 8)) + 'px';
    }
    const arm = (el, ms, touch) => { clearTimeout(wait); over = el; wait = setTimeout(() => { held = touch; show(el); }, ms); };
    root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el === over) return; hide(); if (el) arm(el, 350, false); });
    root.addEventListener('pointerleave', hide);
    root.addEventListener('pointerdown', (e) => { hide(); held = false; from = [e.clientX, e.clientY]; const el = e.target.closest('[data-tip]'); if (el && e.pointerType !== 'mouse') arm(el, 400, true); });
    root.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) hide(); });
    for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, (e) => { if (e.pointerType !== 'mouse') hide(); });
    root.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-tip]')) e.preventDefault(); });
    root.addEventListener('scroll', hide, true); addEventListener('hashchange', hide);
    root.addEventListener('click', (e) => { hide(); if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true); // vừa xem thông số thì không tính là bấm
  }

  DM.start = () => {
    const root = document.getElementById('app');
    tips(root);
    root.addEventListener('click', (e) => {
      const to = DM.HUB && e.target.closest('a[href^="#/"]');
      if (to) { e.preventDefault(); DM.go(to.getAttribute('href').slice(2)); }
      if (e.target.closest('[data-act], a')) DM.sound.play('tap');
      dispatch(e, 'act');
      if (e.detail === 0) dispatch(e, 'press'); // kích hoạt bằng bàn phím hoặc trình đọc màn hình
    });
    root.addEventListener('pointerdown', (e) => dispatch(e, 'press'));
    root.addEventListener('touchstart', () => {}, { passive: true }); // để iOS hiện hiệu ứng :active
    root.addEventListener('input', (e) => dispatch(e, 'input'));
    // Chuột không vuốt ngang được, nên lăn chuột trên kệ hàng sẽ cuộn ngang.
    root.addEventListener('wheel', (e) => {
      const shelf = e.target.closest('.shelf');
      if (!shelf || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      shelf.scrollLeft += e.deltaY;
    }, { passive: false });
    addEventListener('hashchange', () => { if (current) open(root); });
    addEventListener('resize', fit);
    fit();
    begin(root);
    if (!DM.HUB) DM.net.login().then(() => { if (current && route() !== current.path) open(root); else DM.refresh(); }); // số dư và thẻ thật từ máy chủ
  };
})();

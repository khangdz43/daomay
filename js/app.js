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
    next.innerHTML = ctx.def.view(ctx.state);
    patchChildren(root, next.content);
  }

  function open(root) {
    const wanted = location.hash.replace(/^#\/?/, '').split('?')[0];
    // Chưa chọn anh hùng thì luôn về màn chọn.
    const need = DM.net.acct().needHero, path = need ? 'chon-tuong' : Object.hasOwn(screens, wanted) && wanted !== 'chon-tuong' ? wanted : HOME;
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
  }

  function dispatch(event, attr) {
    const el = event.target.closest(`[data-${attr}]`);
    const action = el && current && current.def.actions && current.def.actions[el.dataset[attr]];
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
  DM.reopen = () => open(document.getElementById('app'));
  DM.wake = () => { DM.sound.rest(false); open(document.getElementById('app')); };

  DM.start = () => {
    const root = document.getElementById('app');
    root.addEventListener('click', (e) => {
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
    open(root);
    DM.idle();
    DM.net.login().then(() => { if (current && !!DM.net.acct().needHero !== (current.path === 'chon-tuong')) open(root); else DM.refresh(); }); // số dư và thẻ thật từ máy chủ
  };
})();

// Danh mục trang bị và tinh thể. Máy chủ và trình duyệt dùng chung.
// Mỗi món rơi ra còn có độ tốt `q` ngẫu nhiên, chỉ chủ món đồ thấy, nên người khác không suy ra được chỉ số.
(() => {
  const SLOTS = [
    { id: 'kiem', name: 'Vũ khí', icon: '🗡️' }, { id: 'khien', name: 'Khiên', icon: '🛡️' }, { id: 'mu', name: 'Mũ', icon: '🎩' },
    { id: 'ao', name: 'Áo', icon: '🥋' }, { id: 'quan', name: 'Quần', icon: '👖' }, { id: 'giay', name: 'Giày', icon: '🥾' }, { id: 'choang', name: 'Áo choàng', icon: '🧣' }
  ];
  // Chỉ số chính của từng ô ở 0 sao, tất cả đều là %.
  const MAIN = { kiem: { atk: 5 }, khien: { def: 8, hp: 2 }, mu: { crit: 1.5, hp: 1.5 }, ao: { hp: 5.5, def: 2 }, quan: { hp: 3.5, def: 2 }, giay: { aspd: 2, hp: 1 }, choang: { hp: 3, def: 3 } };
  const PRICE = { giay: 100, quan: 200, mu: 300, khien: 400, choang: 500, ao: 700, kiem: 1000 }; // xu, chỉ đồ theo hệ mới bán ở Cửa hàng
  // Bộ sản xuất chỉ có 70% chỉ số chiến đấu, đổi lại lợi ích ở Vườn.
  const SETS = [
    { id: 'may', name: 'Mây', tier: 'Common', k: 0.85, add: {}, w: 46 },
    { id: 'trung', name: 'Trứng Vàng', tier: 'Rare', k: 0.7, add: {}, w: 16, egg: [10, 25], text: '3 món: 10% trứng nhân đôi. 6 món: 25%' },
    { id: 'gio', name: 'Gió Mùa', tier: 'Rare', k: 0.7, add: {}, w: 16, time: [8, 18], text: '3 món: cây lớn nhanh hơn 8%. 6 món: 18%' },
    { id: 'chien', name: 'Chiến Thần', tier: 'Epic', k: 1, add: { atk: 0.5 }, w: 11, atk: [2, 4], text: '3 món: +2% sức đánh. 6 món: +4%' },
    { id: 'ngoc', name: 'Thạch Ngọc', tier: 'Epic', k: 0.9, add: { hp: 0.5 }, w: 11, hp: [2, 4], text: '3 món: +2% máu. 6 món: +4%' },
    // Năm bộ theo hệ, tách từ trang phục của năm anh hùng. Mua ở Cửa hàng, ai mặc cũng được, không rơi trong tháp (w: 0).
    { id: 'van', name: 'Kim Quang', tier: 'Legendary', shop: true, k: 1.6, add: { crit: 0.6 }, w: 0, atk: [3, 6], text: '3 món: +3% sức đánh. 6 món: +6%' },
    { id: 'moc', name: 'Mộc Linh', tier: 'Legendary', shop: true, k: 1.6, add: { hp: 2 }, w: 0, hp: [3, 6], text: '3 món: +3% máu. 6 món: +6%' },
    { id: 'lam', name: 'Thủy Triều', tier: 'Legendary', shop: true, k: 1.6, add: { aspd: 0.8 }, w: 0, time: [5, 10], text: '3 món: cây lớn nhanh hơn 5%. 6 món: 10%' },
    { id: 'hoa', name: 'Hỏa Diệm', tier: 'Legendary', shop: true, k: 1.6, add: { atk: 1.2 }, w: 0, atk: [3, 6], text: '3 món: +3% sức đánh. 6 món: +6%' },
    { id: 'nguyet', name: 'Thổ Sơn', tier: 'Legendary', shop: true, k: 1.6, add: { def: 3 }, w: 0, hp: [3, 6], text: '3 món: +3% máu. 6 món: +6%' }
  ];
  // Mỗi món theo hệ có một lợi ích nông trại riêng; món càng đắt càng nhiều.
  const FKEY = ['time', 'crop', 'seed', 'back', 'lay', 'egg', 'feed', 'guard', 'fish', 'catch', 'cost'], FBASE = { giay: 2, quan: 2.5, mu: 3, khien: 3.5, choang: 4, ao: 5, kiem: 6 };
  const CRYSTALS = [
    { id: 'trang', name: 'Trắng', color: '#F2F6FF', price: 2 }, { id: 'xanh', name: 'Xanh lá', color: '#6FE38A', price: 5 },
    { id: 'vang', name: 'Vàng', color: '#FFD25E', price: 12 }, { id: 'tim', name: 'Tím', color: '#C58CFF', price: 28 }, { id: 'do', name: 'Đỏ', color: '#FF6B6B', price: 80 }
  ];
  // Nâng sao tốn ba thứ: tinh thể đúng màu, chính món đó (bản khác cùng tên) và xu. Vị trí i là để lên sao i + 1.
  const MAX_STAR = 5, NEED = [30, 40, 50, 60, 80], COPIES = [1, 1, 2, 2, 3];
  const UP_XU = [8, 20, 50, 120, 260]; // xu để lên 1, 2, 3, 4, 5 sao

  const ITEMS = {};
  // Mỗi bộ có một kiểu vũ khí riêng, tên theo đúng hình vẽ.
  const ARM = { may: 'Kiếm', trung: 'Búa', gio: 'Trượng', chien: 'Đao', ngoc: 'Đinh Ba', van: 'Kiếm', moc: 'Trượng', lam: 'Đinh Ba', hoa: 'Đao', nguyet: 'Búa' };
  SLOTS.forEach((s, i) => SETS.forEach((t, j) => { const id = `${s.id}-${t.id}`; ITEMS[id] = { id, slot: s.id, set: t.id, name: `${s.id === 'kiem' ? ARM[t.id] : s.name} ${t.name}`, icon: s.icon, tier: t.tier, ...(t.shop ? { price: PRICE[s.id], farm: [FKEY[(i + (j - 5) * 2) % FKEY.length], FBASE[s.id]] } : {}) }; }));
  const info = (g) => (Object.hasOwn(ITEMS, g) ? ITEMS[g] : null);
  const setOf = (id) => SETS.find((s) => s.id === id);
  const colorFor = (star) => CRYSTALS[star]; // tinh thể cần để lên sao kế tiếp
  const growth = (star) => 1 + 0.5 * star;

  // Chỉ số của một món, cho phép xem trước sao khác.
  function stats(it, star = it.s) {
    const x = info(it.g), t = setOf(x.set), k = growth(star) * (it.q || 1), out = {};
    for (const [n, v] of Object.entries(MAIN[x.slot])) out[n] = v * t.k * k;
    for (const [n, v] of Object.entries(t.add)) out[n] = (out[n] || 0) + v * k;
    for (const n of Object.keys(out)) out[n] = +out[n].toFixed(1);
    return out;
  }
  // Lợi ích nông trại của một món, mỗi sao tăng 20%.
  const farmOf = (it, star = it.s) => { const f = info(it.g).farm; return f ? { [f[0]]: +(f[1] * (1 + 0.2 * star)).toFixed(1) } : {}; };
  // Tổng cộng của các món đang mặc, kèm bonus bộ.
  function total(list) {
    const sum = { hp: 0, atk: 0, def: 0, aspd: 0, crit: 0, hpP: 0, atkP: 0, egg: 0, time: 0, farm: {} }, n = {};
    for (const it of list) { for (const [k, v] of Object.entries(stats(it))) sum[k] += v; for (const [k, v] of Object.entries(farmOf(it))) sum.farm[k] = (sum.farm[k] || 0) + v; const s = info(it.g).set; n[s] = (n[s] || 0) + 1; }
    for (const t of SETS) { const i = n[t.id] >= 6 ? 1 : n[t.id] >= 3 ? 0 : -1; if (i < 0) continue; if (t.egg) sum.egg = t.egg[i]; if (t.time) sum.time = t.time[i]; if (t.atk) sum.atkP = t.atk[i]; if (t.hp) sum.hpP = t.hp[i]; }
    for (const k of ['egg', 'time']) if (sum[k]) sum.farm[k] = (sum.farm[k] || 0) + sum[k];
    return sum;
  }
  // Bộ đang mặc ở từng ô, chỉ để vẽ lên người.
  const look = (list) => Object.fromEntries(list.map((it) => [info(it.g).slot, info(it.g).set]));
  // Khoảng giá ở Chợ. c: { GEAR_BASE, GEAR_MIN, RANGE } do máy chủ quy định. Không có số sao nghĩa là lệnh mua, sao nào cũng nhận.
  function bounds(g, star, c) {
    const x = info(g), of = (s) => c.GEAR_BASE[s] * (x.tier === 'Common' ? 0.7 : 1) + (x.price || 0) * 0.6, any = star === undefined, lo = of(any ? c.GEAR_MIN : star), hi = of(any ? MAX_STAR : star);
    return { min: Math.max(1, Math.ceil(lo * c.RANGE[0])), max: Math.ceil(hi * c.RANGE[1]), base: Math.max(1, Math.round(any ? lo : hi)) };
  }

  const api = { SLOTS, SETS, CRYSTALS, ITEMS, MAX_STAR, NEED, COPIES, UP_XU, info, setOf, colorFor, stats, farmOf, total, look, bounds };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.gear = api;
})();

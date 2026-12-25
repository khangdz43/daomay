// Danh mục trang bị và tinh thể. Máy chủ và trình duyệt dùng chung.
// Mỗi món rơi ra còn có độ tốt `q` ngẫu nhiên, chỉ chủ món đồ thấy, nên người khác không suy ra được chỉ số.
(() => {
  const SLOTS = [
    { id: 'kiem', name: 'Kiếm', icon: '🗡️' }, { id: 'khien', name: 'Khiên', icon: '🛡️' }, { id: 'mu', name: 'Mũ', icon: '🎩' },
    { id: 'ao', name: 'Áo', icon: '🥋' }, { id: 'quan', name: 'Quần', icon: '👖' }, { id: 'giay', name: 'Giày', icon: '🥾' }
  ];
  // Chỉ số chính của từng ô ở 0 sao. aspd: đòn mỗi giây, crit: %.
  const MAIN = { kiem: { atk: 3 }, khien: { def: 3 }, mu: { crit: 1.2 }, ao: { hp: 55 }, quan: { hp: 35, def: 1 }, giay: { aspd: 0.012 } };
  // Bộ sản xuất chỉ có 70% chỉ số chiến đấu, đổi lại lợi ích ở Vườn.
  const SETS = [
    { id: 'may', name: 'Mây', tier: 'Common', k: 0.85, add: {}, w: 46 },
    { id: 'trung', name: 'Trứng Vàng', tier: 'Rare', k: 0.7, add: {}, w: 16, egg: [10, 25], text: '3 món: 10% trứng nhân đôi. 6 món: 25%' },
    { id: 'gio', name: 'Gió Mùa', tier: 'Rare', k: 0.7, add: {}, w: 16, time: [8, 18], text: '3 món: cây lớn nhanh hơn 8%. 6 món: 18%' },
    { id: 'chien', name: 'Chiến Thần', tier: 'Epic', k: 1, add: { atk: 0.5 }, w: 11, atk: [2, 4], text: '3 món: +2% sức đánh. 6 món: +4%' },
    { id: 'ngoc', name: 'Thạch Ngọc', tier: 'Epic', k: 0.9, add: { hp: 9 }, w: 11, hp: [2, 4], text: '3 món: +2% máu. 6 món: +4%' }
  ];
  const CRYSTALS = [
    { id: 'trang', name: 'Trắng', color: '#F2F6FF', price: 1 }, { id: 'xanh', name: 'Xanh lá', color: '#6FE38A', price: 3 },
    { id: 'vang', name: 'Vàng', color: '#FFD25E', price: 8 }, { id: 'tim', name: 'Tím', color: '#C58CFF', price: 20 }, { id: 'do', name: 'Đỏ', color: '#FF6B6B', price: 60 }
  ];
  const MAX_STAR = 5, NEED = 20;
  const UP_HUB = [5, 15, 40, 90, 200]; // Hub để lên 1, 2, 3, 4, 5 sao

  const ITEMS = {};
  for (const s of SLOTS) for (const t of SETS) ITEMS[`${s.id}-${t.id}`] = { id: `${s.id}-${t.id}`, slot: s.id, set: t.id, name: `${s.name} ${t.name}`, icon: s.icon, tier: t.tier };
  const info = (g) => (Object.hasOwn(ITEMS, g) ? ITEMS[g] : null);
  const setOf = (id) => SETS.find((s) => s.id === id);
  const colorFor = (star) => CRYSTALS[star]; // tinh thể cần để lên sao kế tiếp
  const growth = (star) => 1 + 0.5 * star;

  // Chỉ số của một món, cho phép xem trước sao khác.
  function stats(it, star = it.s) {
    const x = info(it.g), t = setOf(x.set), k = growth(star) * (it.q || 1), out = {};
    for (const [n, v] of Object.entries(MAIN[x.slot])) out[n] = v * t.k * k;
    for (const [n, v] of Object.entries(t.add)) out[n] = (out[n] || 0) + v * k;
    for (const n of Object.keys(out)) out[n] = n === 'aspd' ? +out[n].toFixed(3) : +out[n].toFixed(1);
    return out;
  }
  // Tổng cộng của các món đang mặc, kèm bonus bộ.
  function total(list) {
    const sum = { hp: 0, atk: 0, def: 0, aspd: 0, crit: 0, hpP: 0, atkP: 0, egg: 0, time: 0 }, n = {};
    for (const it of list) { for (const [k, v] of Object.entries(stats(it))) sum[k] += v; const s = info(it.g).set; n[s] = (n[s] || 0) + 1; }
    for (const t of SETS) { const i = n[t.id] >= 6 ? 1 : n[t.id] >= 3 ? 0 : -1; if (i < 0) continue; if (t.egg) sum.egg = t.egg[i]; if (t.time) sum.time = t.time[i]; if (t.atk) sum.atkP = t.atk[i]; if (t.hp) sum.hpP = t.hp[i]; }
    return sum;
  }

  const api = { SLOTS, SETS, CRYSTALS, ITEMS, MAX_STAR, NEED, UP_HUB, info, setOf, colorFor, stats, total };
  if (typeof module !== 'undefined') module.exports = api; else window.DM.gear = api;
})();

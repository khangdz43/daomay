// Nhạc nền: các bản cổ điển đã hết bản quyền tác giả, chép lại thành nốt để sound.js tự đàn.
// Khóa là tên màn hình hoặc trạng thái trận. u: giây mỗi đơn vị; v: các bè.
// Nốt viết "C5/2" (cao độ/độ dài, bỏ độ dài là 1), "-" là nghỉ, "+" là chồng nốt.
DM.THEMES = (() => {
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (s) => { const [, n, a, o] = s.match(/^([A-G])([#b]?)(\d)$/); return STEP[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (Number(o) + 1); };
  const line = (text, shift = 0) => text.trim().split(/\s+/).map((tok) => { const [p, d] = tok.split('/'); return { d: Number(d || 1), m: p === '-' ? [] : p.split('+').map((x) => midi(x) + shift) }; });
  const up = (n) => (text) => line(text, n);
  const join = (...parts) => parts.flatMap((p) => (typeof p === 'string' ? line(p) : p));

  // Đệm theo hợp âm. Mỗi kiểu là danh sách [độ dài, 'b' bè trầm | 'f' quãng năm trầm | 'c' cả hợp âm | số thứ tự nốt].
  const STYLE = {
    waltz: [[2, 'b'], [2, 'c'], [2, 'c']],
    march: [[2, 'b'], [2, 'c'], [2, 'f'], [2, 'c']],
    half: [[2, 'b'], [2, 'c']],
    arp: [[1, 'b'], [1, 0], [1, 1], [1, 2], [1, 3], [1, 2], [1, 1], [1, 0]],
    lull: [[1, 'b'], [1, 0], [1, 1], [1, 2], [1, 1], [1, 0]],
    trem: [[1, 'b'], [1, 'c'], [1, 'c'], [1, 'c']]
  };
  function chords(style, names) {
    return names.trim().split(/\s+/).flatMap((name) => {
      const [, n, a, kind] = name.match(/^([A-G])([#b]?)(m7|m|7|)$/), root = midi(n + a + '3'), third = kind[0] === 'm' ? 3 : 4;
      const base = root > 56 ? root - 12 : root, tones = kind.includes('7') ? [0, third, 7, 10] : [0, third, 7, 12];
      const top = tones.map((t) => base + t), bass = base - 12, low = bass + 7 > 50 ? bass - 5 : bass + 7;
      return STYLE[style].map(([d, what]) => ({ d, m: what === 'b' ? [bass] : what === 'f' ? [low] : what === 'c' ? top.slice(0, 3) : [top[what]] }));
    });
  }
  // Dãy rải của Bach: 5 nốt mỗi ô nhịp, đánh hai lần.
  const prelude = (bars) => bars.trim().split('|').flatMap((bar) => { const n = bar.trim().split(/\s+/).map(midi), one = [0, 1, 2, 3, 4, 2, 3, 4].map((i) => ({ d: 1, m: [n[i]] })); return [...one, ...one]; });
  const rest = (d) => [{ d, m: [] }];

  /* ---------- Pachelbel: Canon ---------- */
  const CANON = 'D A Bm F#m G D G A';
  const canon1 = 'F#5/8 E5/8 D5/8 C#5/8 B4/8 A4/8 B4/8 C#5/8';
  const canon2 = 'D5/8 C#5/8 B4/8 A4/8 G4/8 F#4/8 G4/8 E4/8';
  const canon3 = 'D5/4 F#5/4 A5/4 G5/4 F#5/4 D5/4 F#5/4 E5/4 D5/4 B4/4 D5/4 A4/4 G4/4 B4/4 A4/4 G4/4';
  const canon4 = 'A5/2 F#5 G5 A5/2 F#5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5 F#5/2 D5 E5 F#5/2 F#4 G4 A4 B4 A4 G4 A4 F#4 G4 A4 G4/2 B4 A4 G4/2 F#4 E4 F#4 E4 D4 E4 F#4 G4 A4 B4 G4/2 B4 A4 B4/2 C#5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5';

  /* ---------- Beethoven: Ánh trăng ---------- */
  const tri = (...sets) => sets.map((s) => s).join(' ');
  const cs = 'G#3 C#4 E4', moonArp = tri(cs, cs, cs, cs, cs, cs, cs, cs, 'A3 C#4 E4', 'A3 C#4 E4', 'A3 D4 F#4', 'A3 D4 F#4', 'G#3 C4 F#4', 'G#3 C#4 E4', 'G#3 C#4 D#4', 'F#3 C4 D#4', 'E3 G#3 C#4', cs, cs, cs, 'G#3 D#4 F#4', 'G#3 D#4 F#4', 'G#3 D#4 F#4', 'G#3 D#4 F#4', cs, cs, 'A3 C#4 F#4', 'A3 C#4 F#4', 'G#3 B3 E4', 'G#3 B3 E4', 'A3 B3 D#4', 'A3 B3 D#4', 'G#3 B3 E4', 'G#3 B3 E4', 'G#3 B3 E4', 'G#3 B3 E4');
  const moonTop = '-/48 -/9 G#4/2 G#4/1 G#4/9 G#4/2 G#4/1 G#4/6 A4/6 G#4/6 F#4/3 B4/3 E4/12';
  const moonLow = 'C#3+C#2/12 B2+B1/12 A2/6 F#2/6 G#2/6 G#2/6 C#3+C#2/12 C3+C2/12 C#3/6 F#2/6 B2/6 B1/6 E2+E3/12';

  /* ---------- Mozart: Hành khúc Thổ Nhĩ Kỳ ---------- */
  const turkA = 'B4 A4 G#4 A4 C5/4 D5 C5 B4 C5 E5/4 F5 E5 D#5 E5 B5 A5 G#5 A5 B5 A5 G#5 A5 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4';
  const turkB = 'E5/2 F5/2 G5/2 G5/2 A5 G5 F5 E5 D5/4 E5/2 F5/2 G5/2 G5/2 A5 G5 F5 E5 D5/4 C5/2 D5/2 E5/2 E5/2 F5 E5 D5 C5 B4/4 C5/2 D5/2 E5/2 E5/2 F5 E5 D5 C5 B4/4';
  const turkLA = () => join(rest(4), chords('march', 'Am Am Am Am Em Em Em'), 'E3/4');
  const turkLB = () => join(rest(4), chords('march', 'C G C G Am E Am'), 'E3/4');

  /* ---------- Grieg: Trong hang Vua núi ---------- */
  const king = 'B3 C#4 D4 E4 F#4 D4 F#4/2 F4 C#4 F4/2 E4 C4 E4/2 B3 C#4 D4 E4 F#4 D4 F#4 B4 A4 F#4 D4 F#4 A4/4';
  const king5 = 'F#4 G#4 A#4 B4 C#5 A#4 C#5/2 D5 A#4 D5/2 C#5 A#4 C#5/2 F#4 G#4 A#4 B4 C#5 A#4 C#5/2 D5 A#4 D5/2 C#5/4';

  /* ---------- Beethoven: Định mệnh ---------- */
  const fateA = '- G4 G4 G4 Eb4/4 - F4 F4 F4 D4/8';
  const fateB = '- G4 G4 G4 Eb4 Ab4 Ab4 Ab4 G4 Eb5 Eb5 Eb5 C5/4 - G4 G4 G4 D4 Ab4 Ab4 Ab4 G4 F5 F5 F5 D5/4 - G5 G5 F5 Eb5/4 - G5 G5 F5 Eb5/4 - G5 G5 F5 Eb5/2 C5/2 G5/8';
  const fateL = () => chords('trem', 'Cm Cm Cm Cm G7 G7 G7 G7 Cm Cm Cm Cm Cm Cm G G');

  /* ---------- Rossini: William Tell ---------- */
  const tell = 'G4 G4 G4/2 G4 G4 G4/2 G4 G4 C5/2 D5/2 E5/2 G4 G4 G4/2 G4 G4 G4/2 C5 E5 D5/2 B4/2 G4/2 G4 G4 G4/2 G4 G4 G4/2 G4 G4 C5/2 D5/2 E5/2 C5 E5 G5/5 F5 E5 D5 C5/2 E5/2 C5/2';
  const tellL = 'C C C G C C C C';

  /* ---------- Beethoven: Hoan ca ---------- */
  const joyA = 'F#5/2 F#5/2 G5/2 A5/2 A5/2 G5/2 F#5/2 E5/2 D5/2 D5/2 E5/2 F#5/2 F#5/3 E5 E5/4 F#5/2 F#5/2 G5/2 A5/2 A5/2 G5/2 F#5/2 E5/2 D5/2 D5/2 E5/2 F#5/2 E5/3 D5 D5/4';
  const joyB = 'E5/2 E5/2 F#5/2 D5/2 E5/2 F#5 G5 F#5/2 D5/2 E5/2 F#5 G5 F#5/2 E5/2 D5/2 E5/2 A4/2 F#5/2 F#5/2 F#5/2 G5/2 A5/2 A5/2 G5/2 F#5/2 E5/2 D5/2 D5/2 E5/2 F#5/2 E5/3 D5 D5/4';
  const joyLA = 'D A D A D A D D', joyLB = 'A A A A D A D D';

  /* ---------- Mozart: Tiểu dạ khúc ---------- */
  const klein = 'G4/2 - D4 G4/2 - D4 G4 D4 G4 B4 D5/2 -/2 C5/2 - A4 C5/2 - A4 C5 A4 F#4 A4 D4/2 -/2 G4/2 G4/3 B4 A4 G4 G4 F#4 F#4/3 A4 C5 F#4 A4 G4 G4/3 B4 A4 G4 G4 F#4 F#4/3 A4 C5 F#4 G4/2 B4/2 D5/2 G5/2 G5/4 -/4';
  const kleinL = 'G G D7 D7 G D7 G D7 G G';

  /* ---------- Petzold: Menuet cung Sol ---------- */
  const minA = 'D5/2 G4 A4 B4 C5 D5/2 G4/2 G4/2 E5/2 C5 D5 E5 F#5 G5/2 G4/2 G4/2 C5/2 D5 C5 B4 A4 B4/2 C5 B4 A4 G4';
  const min1 = 'F#4/2 G4 A4 B4 G4 A4/6', min2 = 'A4/2 B4 A4 G4 F#4 G4/6';
  const minB = 'B5/2 G5 A5 B5 G5 A5/2 D5 E5 F#5 D5 G5/2 E5 F#5 G5 D5 C#5/2 B4 C#5 A4/2 A4 B4 C#5 D5 E5 F#5 G5/2 F#5/2 E5/2 F#5/2 A4/2 C#5/2 D5/6 D5/2 G4 F#4 G4/2 E5/2 G4 F#4 G4/2 D5/2 C5/2 B4/2 A4 G4 F#4 G4 A4/2 D4 E4 F#4 G4 A4 B4 C5/2 B4/2 A4/2 B4 D5 G4/2 F#4/2 G4/6';

  /* ---------- Offenbach: Can-can ---------- */
  const can1 = 'C5/4 D5 F5 E5 D5 G5/2 G5/2 G5 A5 E5 F5 D5/2 D5/2 D5 F5 E5 D5 C5 C6 B5 A5 G5 F5 E5 D5';
  const can2 = 'C5/4 D5 F5 E5 D5 G5/2 G5/2 G5 A5 E5 F5 D5/2 D5/2 D5 F5 E5 D5 C5 G5 D5 E5 C5/4';
  const canL = 'C G C C G G C G C G C C G G G C';

  /* ---------- Tchaikovsky: Hồ thiên nga ---------- */
  const swan = 'F#5/4 B4 C#5 D5 E5 F#5/3 D5 F#5/3 D5 F#5/3 B4 D5 B4 G4 D5';
  const swanL = 'Bm Bm G Bm Bm Bm G Bm';

  /* ---------- Brahms: Hát ru ---------- */
  const lull = 'A4 A4 C5/4 A4 A4 C5/4 A4 C5 F5/2 E5/3 D5 D5/2 C5/2 G4 A4 Bb4/2 G4/2 G4 A4 Bb4/4 G4 Bb4 E5 D5 C5/2 E5/2 F5/4 F4 F4 F5/4 D5 Bb4 C5/4 A4 F4 Bb4/2 C5/2 D5/2 C5/4 F4 F4 F5/4 D5 Bb4 C5/4 A4 F4 Bb4/2 A4/2 G4/2 F4/4';

  /* ---------- Beethoven: Thư gửi Elise ---------- */
  const elise = 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4/2 - C4 E4 A4 B4/2 - E4 G#4 B4 C5/2 - E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4/2 - C4 E4 A4 B4/2 - E4 C5 B4';
  const eliseB = 'A4/2 - B4 C5 D5 E5/3 G4 F5 E5 D5/3 F4 E5 D5 C5/3 E4 D5 C5 B4/2 - E4 E5 - - D#5 E5 D#5';
  const eA = 'A2 E3 A3 -/3', eE = 'E2 E3 G#3 -/3', eliseL = `-/8 ${eA} ${eE} ${eA} -/6 ${eA} ${eE}`;
  const eliseLB = `${eA} C3 G3 C4 -/3 G2 G3 B3 -/3 ${eA} E2 E3 E4 -/3 -/4`;

  /* ---------- Bach: Prelude cung Đô ---------- */
  const bach = 'C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|B3 D4 G4 D5 G5|B3 C4 E4 G4 C5|A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 Bb3 E4 G4 C#5|F3 A3 D4 A4 D5|F3 Ab3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4|D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4|C3 G3 Bb3 C4 E4|F2 F3 A3 C4 E4|F#2 C3 A3 C4 Eb4|Ab2 F3 B3 C4 D4|G2 F3 G3 B3 D4|G2 E3 G3 C4 E4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4';

  /* ---------- Satie: Gymnopédie số 1 ---------- */
  const gymTop = '- F#5 A5 G5 F#5 C#5 B4 C#5 D5 A4/3 F#4/3 F#4/9';
  const gymBar = 'G2 B3+D4+F#4/2 D2 A3+C#4+F#4/2';

  const v = (i, g, n) => ({ i, g, n });
  return {
    // Đảo: Canon của Pachelbel
    dao: { u: 0.145, v: [v('piano', 0.05, join(canon1, canon2, canon3, canon4, canon2, canon3)), v('harp', 0.026, chords('arp', Array(6).fill(CANON).join(' ')))] },
    // Tháp Mây, lúc chờ: Sonata Ánh trăng
    'leo-thap': { u: 0.33, v: [v('piano', 0.06, line(moonTop)), v('piano', 0.03, line(moonArp)), v('piano', 0.04, line(moonLow))] },
    // Tháp Mây, đánh thường: Hành khúc Thổ Nhĩ Kỳ
    fight: { u: 0.112, drum: 4, v: [v('piano', 0.042, join(turkA, turkA, turkB, turkA)), v('piano', 0.024, join(turkLA(), turkLA(), turkLB(), turkLA()))] },
    // Tháp Mây, đánh trùm: Trong hang Vua núi
    boss: { u: 0.17, drum: 2, v: [v('strings', 0.03, join(king, king5, up(12)(king), up(12)(king5))), v('piano', 0.05, join(...['B2/2 F#3/2', 'F#2/2 C#3/2', 'B2/2 F#3/2', 'F#2/2 C#3/2'].map((b) => Array(8).fill(b).join(' '))))] },
    // Đấu P2P, sảnh chờ: Giao hưởng số 5
    'dau-truong': { u: 0.15, v: [v('strings', 0.034, join(fateA, fateB, up(12)(fateA), fateB)), v('piano', 0.03, join(up(-12)(fateA), fateL(), up(-12)(fateA), fateL()))] },
    // Đấu P2P, vào trận: William Tell
    duel: { u: 0.105, drum: 4, v: [v('brass', 0.03, join(tell, up(5)(tell), up(12)(tell), up(7)(tell))), v('piano', 0.028, join(...[0, 5, 0, 7].map((k) => chords('march', tellL).map((e) => ({ d: e.d, m: e.m.map((m) => m + k) })))))] },
    // Bảng xếp hạng: Hoan ca
    bxh: { u: 0.2, v: [v('brass', 0.03, join(joyA, joyB)), v('piano', 0.03, join(chords('march', joyLA), chords('march', joyLB)))] },
    // Đội hình: Tiểu dạ khúc
    'doi-hinh': { u: 0.19, v: [v('strings', 0.03, join(up(12)(klein), klein)), v('piano', 0.028, chords('march', kleinL + ' ' + kleinL))] },
    // Cửa hàng: Menuet cung Sol
    'cua-hang': { u: 0.21, v: [v('harp', 0.045, join(minA, min1, minA, min2, minB)), v('piano', 0.024, chords('waltz', 'G G C G Am G D D G G C G Am G D G G D Em A A Em A D G C G D D D D G'))] },
    // Chợ P2P: Can-can
    'cho-p2p': { u: 0.14, v: [v('piano', 0.042, join(can1, can2, up(12)(can1), can2)), v('piano', 0.024, chords('half', canL + ' ' + canL))] },
    // Mở trứng: Hồ thiên nga
    'mo-trung': { u: 0.29, v: [v('strings', 0.034, join(swan, 'B4/5 E5 D5 C#5', swan, 'B4/8')), v('harp', 0.024, chords('arp', swanL))] },
    // Lai pet: Hát ru
    'lai-pet': { u: 0.3, v: [v('box', 0.05, line(lull)), v('harp', 0.024, join(rest(2), chords('lull', 'F F F C C7 C7 C7 F Bb F C F Bb F C'), 'F3/4'))] },
    // Bộ sưu tập: Thư gửi Elise
    'suu-tap': { u: 0.19, v: [v('box', 0.045, join(elise, 'A4/4', elise, eliseB)), v('piano', 0.03, join(eliseL, 'A2 E3 A3 -', eliseL, eliseLB))] },
    // Ví: Prelude của Bach
    vi: { u: 0.21, v: [v('piano', 0.045, prelude(bach))] },
    // Duyệt rút: Gymnopédie
    'duyet-rut': { u: 0.72, v: [v('piano', 0.08, join('-/12', gymTop, gymTop)), v('piano', 0.055, line(Array(10).fill(gymBar).join(' ')))] }
  };
})();

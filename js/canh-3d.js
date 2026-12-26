// Bộ dựng hình 3D nhỏ gọn bằng WebGL2, không cần thư viện ngoài: đổ bóng, sương mù, cây rung theo gió, mây, nước.
// Cả game dùng chung một khung vẽ, chuyển màn thì khung vẽ được gắn sang chỗ mới.
//
//   DM.g3.mesh('ten', (b) => { b.box(...); b.lathe(...); }, { mat })   khai báo mẫu, dựng khi cần lần đầu
//   DM.g3.attach(host, scene)   scene.frame(dt, t, put, view) đặt vật thể mỗi khung hình bằng put(ten, x, y, z, s, yaw, pitch, phase, sy)
//                               và trả về { eye, at, fov }; bare: true thì nền trong suốt. scene.tap(x, y), scene.drag(dx, dy), scene.zoom(k) là tùy chọn.
DM.g3 = (() => {
  const { sin, cos, sqrt, hypot, PI, min, max, floor, abs, tan } = Math;
  const STRIDE = 10;
  // Loại bề mặt: 0 thường, 1 đất cỏ, 2 nước, 3 biển mây, 4 ánh sáng cộng màu, 5 tự phát sáng, 6 da và vải mềm của nhân vật.
  const MAT = { std: 0, land: 1, water: 2, cloud: 3, glow: 4, lit: 5, soft: 6 };

  /* ---------- Màu và véc tơ ---------- */
  const cache = {};
  const rgb = (h) => (typeof h !== 'string' ? h : cache[h] || (cache[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)));
  const shade = (c, k) => rgb(c).map((v) => min(1, v * k));
  const blend = (a, b, k) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * k); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /* ---------- Dựng mẫu ---------- */
  // fine dưới 1 thì dựng bản thưa hơn, dùng cho nhân vật ở xa.
  function builder(seed = 7, fine = 1) {
    const v = [], rand = DM.land.rng(seed), few = (n) => (fine < 1 ? max(4, Math.round(n * fine)) : n);
    let base = []; // các phép đặt đang mở, trong ra ngoài: { x, y, z, s, ry, rx, rz }
    const turn = (p, m) => { let [x, y, z] = p, c, s; if (m.rz) { c = cos(m.rz); s = sin(m.rz); [x, y] = [x * c - y * s, x * s + y * c]; } if (m.rx) { c = cos(m.rx); s = sin(m.rx); [y, z] = [y * c - z * s, y * s + z * c]; } if (m.ry) { c = cos(m.ry); s = sin(m.ry); [x, z] = [x * c + z * s, -x * s + z * c]; } return [x, y, z]; };
    const vert = (p, n, c, w = 0) => { for (const m of base) { const k = m.s || 1; p = turn(p, m); p = [p[0] * k + (m.x || 0), p[1] * k + (m.y || 0), p[2] * k + (m.z || 0)]; n = turn(n, m); } v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], w); };
    const b = {
      v, rand, vert,
      at(m, f) { const old = base; base = [m, ...old]; f(b); base = old; return b; }, // lồng nhau được
      tri(p, q, r, c, w) { c = rgb(c); const n = norm(cross(sub(q, p), sub(r, p))); vert(p, n, c, w); vert(q, n, c, w); vert(r, n, c, w); return b; },
      quad(p, q, r, s, c, w) { b.tri(p, q, r, c, w); return b.tri(p, r, s, c, w); },
      // Hộp có đáy ở y.
      box(x, y, z, w, h, d, c, ry = 0) {
        c = rgb(c); const C = cos(ry), S = sin(ry), P = (i, j, k) => { const a = (i - 0.5) * w, e = (k - 0.5) * d; return [x + a * C + e * S, y + j * h, z - a * S + e * C]; };
        const f = (p, q, r, s, k) => b.quad(p, q, r, s, c.map((t) => min(1, t * k)));
        f(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), 1); f(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), 1); f(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), 1); f(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), 1); f(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), 1.04); f(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), 0.7);
        return b;
      },
      // Xoay một đường viền [[bán kính, cao], ...] quanh trục đứng. c là màu hoặc hàm (k từ dưới lên, góc) => màu.
      lathe(x, y, z, line, n, c, { sx = 1, sz = 1, w = 0 } = {}) {
        n = few(n); const col = typeof c === 'function' ? c : () => c, N = line.map(([r, h], i) => { const a = line[max(0, i - 1)], e = line[min(line.length - 1, i + 1)], dr = e[0] - a[0], dh = e[1] - a[1], l = hypot(dr, dh) || 1; return [dh / l, -dr / l]; });
        const P = (i, j) => { const t = (j / n) * PI * 2, [r, h] = line[i]; return [[x + sin(t) * r * sx, y + h, z + cos(t) * r * sz], norm([sin(t) * N[i][0] / sx, N[i][1], cos(t) * N[i][0] / sz])]; };
        for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < n; j++) { const q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], m = [i, i, i + 1, i + 1].map((k) => rgb(col(k / (line.length - 1), j / n))); for (const k of [0, 1, 2, 0, 2, 3]) vert(q[k][0], q[k][1], m[k], w); }
        return b;
      },
      cyl: (x, y, z, r0, r1, h, n, c) => b.lathe(x, y, z, r1 ? [[0, 0], [r0, 0], [r0, 0.001], [r1, h - 0.001], [r1, h], [0, h]] : [[0, 0], [r0, 0], [r0, 0.001], [0, h]], n, c),
      ball: (x, y, z, rx, ry, rz, c, n = 12) => b.lathe(x, y, z, [...Array((few(n) >> 1) + 1)].map((_, i, a) => { const t = (i / (a.length - 1)) * PI; return [sin(t), -cos(t) * ry]; }), n, c, { sx: rx, sz: rz }),
      // Ống theo đường gấp khúc: thân cây, cành, đuôi, tay.
      tube(pts, r, n, c, w = 0) {
        n = few(n); if (fine < 1 && pts.length > 4) pts = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
        let keep = null; // giữ hướng qua từng đốt để ống không bị xoắn
        const col = typeof c === 'function' ? c : () => c, R = typeof r === 'function' ? r : (k) => r[0] + (r[1] - r[0]) * k, ring = pts.map((p, i) => { const d = norm(sub(pts[min(pts.length - 1, i + 1)], pts[max(0, i - 1)])), u = keep = norm(keep ? sub(keep, d.map((x) => x * dot(keep, d))) : cross(abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), q = cross(d, u), k = i / (pts.length - 1); return [...Array(n + 1)].map((_, j) => { const t = (j / n) * PI * 2, m = [0, 1, 2].map((a) => u[a] * cos(t) + q[a] * sin(t)); return [[0, 1, 2].map((a) => p[a] + m[a] * R(k)), m, rgb(col(k)), typeof w === 'function' ? w(k) : w]; }); });
        for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < n; j++) for (const [a, e] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) vert(...ring[a][e]);
        const last = ring[ring.length - 1], tip = pts[pts.length - 1]; for (let j = 0; j < n; j++) { const d = norm(sub(tip, pts[pts.length - 2])); vert(last[j][0], d, last[j][2], last[j][3]); vert(last[j + 1][0], d, last[j][2], last[j][3]); vert(tip, d, last[j][2], last[j][3]); }
        return b;
      },
      // Tán lá: nhiều phiến lá nhỏ rải trên một khối bầu dục, sáng ở trên và tối ở trong.
      leaves(x, y, z, rx, ry, rz, n, size, c, w = 1) {
        for (let i = 0; i < n; i++) {
          const u = rand() * 2 - 1, a = rand() * PI * 2, q = sqrt(1 - u * u), d = [q * cos(a), u, q * sin(a)], k = 0.62 + 0.38 * sqrt(rand()), p = [x + d[0] * rx * k, y + d[1] * ry * k, z + d[2] * rz * k], N = norm([d[0], d[1] * 0.8 + 0.45, d[2]]);
          const e = norm([rand() - 0.5, (rand() - 0.6) * 0.8, rand() - 0.5]), f = norm(cross(e, [rand() - 0.5, 1, rand() - 0.5])), s = size * (0.7 + rand() * 0.6), m = shade(typeof c === 'function' ? c(rand()) : c, (0.62 + 0.3 * (u * 0.5 + 0.5) + 0.22 * (k - 0.62)) * (0.86 + rand() * 0.3));
          const A = p.map((t, j) => t - e[j] * s), B = p.map((t, j) => t + f[j] * s * 0.45), C = p.map((t, j) => t + e[j] * s), D = p.map((t, j) => t - f[j] * s * 0.45);
          for (const r of [A, B, C, A, C, D]) vert(r, N, m, w);
        }
        return b;
      },
      // Tàu lá dài cong xuống: cau, chuối, tre, ngô, lúa. split: xẻ thành nhiều lá nhỏ.
      frond(x, y, z, yaw, { len, rise = 0.6, drop = 1, width, c, seg = 6, split = false, w = 1 }) {
        const dx = sin(yaw), dz = cos(yaw), P = (k) => [x + dx * len * k, y + rise * len * k - drop * len * k * k, z + dz * len * k], sx = dz, sz = -dx;
        for (let i = 0; i < seg; i++) {
          const k = i / seg, e = (i + 1) / seg, p = P(k), q = P(e), W = (t) => width * sin(PI * min(1, 0.12 + t * 0.88)) , a = W(k), h = W(e), col = shade(c, 0.8 + 0.35 * k + rand() * 0.08);
          for (const s of [1, -1]) {
            const N = norm([sx * s * 0.35 + dx * 0.2, 1, sz * s * 0.35 + dz * 0.2]), sag = split ? 0.55 : 0.22, V = (o, t, back = 0) => [o[0] + sx * s * t + dx * back, o[1] - t * sag, o[2] + sz * s * t + dz * back];
            const quad = split ? [p, V(p, a, len * 0.06), V(p, a, len * 0.06), P(k + 0.6 / seg)] : [p, V(p, a), V(q, h), q];
            for (const [j, r] of [[0, quad[0]], [1, quad[1]], [2, quad[2]], [0, quad[0]], [2, quad[2]], [3, quad[3]]]) vert(r, N, col, w * (k + (j ? 0.2 : 0)));
          }
        }
        return b;
      },
      // Mái ngói cong kiểu đình làng: rộng w, sâu d, cao h, nóc dài top, góc hất lên up.
      roof(x, y, z, w, d, h, { top = w * 0.45, up = 0.35, c = '#A8452E', thick = 0.12, n = 14 } = {}) {
        const side = (S, long) => {
          const P = (u, t) => { const X = long ? top / 2 + (w / 2 - top / 2) * t : (d / 2) * t, Z = long ? (d / 2) * t : top / 2 + (w / 2 - top / 2) * t, Y = h * (1 - t) ** 1.45 + up * t ** 3 * abs(u) ** 5; return long ? [x + u * X * S, y + Y, z + Z * S] : [x + Z * S, y + Y, z - u * X * S]; };
          for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const u = -1 + (2 * i) / n, e = -1 + (2 * (i + 1)) / n, k = j / 5, m = (j + 1) / 5; b.quad(P(u, m), P(e, m), P(e, k), P(u, k), shade(c, (i % 2 ? 1.08 : 0.86) * (0.92 + (j % 2) * 0.1))); if (j === 4) { const g = (p) => [p[0], p[1] - thick, p[2]]; b.quad(g(P(u, 1)), g(P(e, 1)), P(e, 1), P(u, 1), shade(c, 0.6)); } }
        };
        for (const s of [1, -1]) { side(s, true); side(s, false); }
        if (top > 0.1) b.box(x, y + h - 0.06, z, top + 0.3, 0.2, 0.24, shade(c, 0.7));
        return b;
      }
    };
    return b;
  }

  /* ---------- Ma trận (cột trước) ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const persp = (f, asp, n, r) => { const t = 1 / tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]; };
  const ortho = (s, n, f) => [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  function look(e, a, up = [0, 1, 0]) { const f = norm(sub(a, e)), r = norm(cross(f, up)), u = cross(r, f); return { m: [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1], f, r, u }; }

  /* ---------- Mã chạy trên card đồ họa ---------- */
  const SKY = `
    const vec3 SUN=vec3(${norm([0.52, 0.72, 0.46]).map((x) => x.toFixed(4)).join(',')});
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
    vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.74,.83,.93),vec3(.13,.34,.78),pow(h,.55));c+=vec3(1.,.72,.42)*.35*pow(max(dot(d,SUN),0.),8.);return c;}
    vec3 tone(vec3 c){c*=.86;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}`;
  const VS = `#version 300 es
    layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in float aW;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;
    uniform mat4 uVP,uSP;uniform float uT;out vec3 vN,vC,vW;out vec4 vS;out float vK;
    vec3 rot(vec3 p){float c=cos(i1.y),s=sin(i1.y);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(i1.x);s=sin(i1.x);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
    void main(){vec3 p=aP*i0.w;p.y*=i1.w;vec3 w=rot(p)+i0.xyz;
      if(aW>0.){float g=sin(uT*1.5+i1.z+w.x*.35+w.z*.27)+.45*sin(uT*3.7+w.x*1.7+w.y*1.3);w.x+=g*aW*.06;w.z+=g*aW*.04;}
      vN=rot(aN);vC=aC;vW=w;vK=aW;vS=uSP*vec4(w+vN*.06,1.);gl_Position=uVP*vec4(w,1.);}`;
  const FS = `#version 300 es
    precision highp float;precision highp sampler2DShadow;in vec3 vN,vC,vW;in vec4 vS;in float vK;uniform vec3 uE;uniform float uT,uFog;uniform int uM;uniform sampler2DShadow uS;out vec4 o;
    ${SKY}
    float shadow(){vec3 q=vS.xyz/vS.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float e=1./2048.,s=0.;s+=texture(uS,vec3(q.xy+vec2(-e,-e*.4),q.z-.0009));s+=texture(uS,vec3(q.xy+vec2(e*.4,-e),q.z-.0009));s+=texture(uS,vec3(q.xy+vec2(e,e*.4),q.z-.0009));s+=texture(uS,vec3(q.xy+vec2(-e*.4,e),q.z-.0009));
      vec2 m=abs(q.xy-.5)*2.;return mix(s*.25,1.,smoothstep(.85,1.,max(m.x,m.y)));}
    void main(){vec3 base=pow(vC,vec3(2.2)),N=normalize(vN),V=normalize(uE-vW);if((uM==6||vK==0.&&uM==0)&&dot(N,V)<0.)N=-N;float dist=length(uE-vW),a=1.;vec3 c;
      if(uM==4){float f=1.-exp(-dist*dist*.00004);vec3 g=vC*vK*(1.-f*.6);o=vec4(g,max(g.r,max(g.g,g.b)));return;}
      if(uM==3){vec2 p=vW.xz*.022+vec2(uT*.012,0.);float n=fbm(p+fbm(p*1.7)*.9),e=fbm(p+vec2(.12,.1)+fbm(p*1.7)*.9);c=mix(vec3(.55,.68,.88),vec3(1.05,1.03,1.),smoothstep(.25,.7,n))+vec3(1.,.8,.6)*(n-e)*.9;}
      else if(uM==2){vec2 p=vW.xz;float n1=noise(p*1.3+uT*.5)-noise(p*1.3+vec2(.2,0.)+uT*.5),n2=noise(p*3.1-uT*.7)-noise(p*3.1+vec2(0.,.15)-uT*.7);N=normalize(vec3(n1*.7+n2*.3,1.,n2*.5));float f=pow(1.-max(dot(N,V),0.),3.);vec3 r=reflect(-V,N);c=mix(vec3(.03,.2,.22),sky(r),.18+.75*f)*mix(.65,1.,shadow());c+=vec3(1.,.9,.7)*pow(max(dot(r,SUN),0.),180.)*2.;a=.86;}
      else{
        if(uM==1){float n=fbm(vW.xz*.55),q=noise(vW.xz*7.),g=noise(vW.xz*23.);base*=.5+.46*n+.2*q+.16*g;float r=smoothstep(.8,.55,N.y);base=mix(base,vec3(.24,.17,.11)*(.55+fbm(vec2(vW.x+vW.z,vW.y*2.2)*.8)*1.1),r);}
        if(uM==5){float f=pow(1.-abs(dot(N,V)),2.);c=base*(.75+.6*max(dot(N,SUN),0.))+base*.9+vec3(1.)*f*.5;}
        else if(uM==6){float nv=max(dot(N,V),0.),w=clamp((dot(N,SUN)+.3)/1.3,0.,1.),sh=mix(.3,1.,shadow());vec3 amb=mix(vec3(.3,.25,.25),vec3(.42,.49,.64),N.y*.5+.5);
          c=base*(amb+vec3(1.62,1.42,1.14)*w*w*sh)+base*vec3(.5,.22,.14)*(1.-w)*w*1.3;c+=vec3(1.,.97,.9)*pow(max(dot(reflect(-SUN,N),V),0.),38.)*sh*.22;c+=mix(vec3(.55,.7,1.),vec3(1.,.9,.72),w)*pow(1.-nv,3.)*.3*(.4+.6*max(N.y+.3,0.));}
        else{float d=dot(N,SUN),sh=shadow(),lit=vK>0.?max(d,0.)*.75+.25+.35*pow(max(dot(-V,SUN),0.),3.):max(d,0.);
          vec3 amb=mix(vec3(.23,.21,.17),vec3(.38,.48,.66),N.y*.5+.5);c=base*(amb+vec3(2.25,1.98,1.55)*lit*sh);c+=vec3(1.,.95,.85)*pow(max(dot(reflect(-SUN,N),V),0.),24.)*sh*.05;}
      }
      float f=1.-exp(-pow(dist*uFog,2.));c=mix(c,sky(normalize(vec3(-V.x,max(-V.y,.02),-V.z))),f);o=vec4(tone(c),a);}`;
  const FS0 = `#version 300 es
    precision mediump float;void main(){}`;
  const SV = `#version 300 es
    out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,1.,1.);}`;
  const SF = `#version 300 es
    precision highp float;in vec2 q;uniform vec3 uR,uU,uF;uniform float uT;out vec4 o;${SKY}
    void main(){vec3 d=normalize(uF+uR*q.x+uU*q.y),c=sky(d);if(d.y>.01){vec2 p=d.xz/(d.y+.18)*1.1+uT*.006;float n=fbm(p*1.6),k=smoothstep(.5,.78,n)*smoothstep(.01,.2,d.y);c=mix(c,vec3(1.02,1.,.98)-.25*smoothstep(.7,.95,n),k*.85);}c+=vec3(1.,.85,.6)*3.*smoothstep(.9992,.9997,dot(d,SUN));o=vec4(tone(c),1.);}`;

  /* ---------- Khung vẽ ---------- */
  const defs = {};
  const mesh = (name, make, opt = {}) => { defs[name] = { make, mat: 'std', ...opt }; };
  let R = null;

  function create() {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    canvas.className = 'g3';
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const main = prog(VS, FS), dark = prog(VS, FS0), sky = prog(SV, SF), none = gl.createVertexArray();
    const SM = 2048, tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const meshes = {}, SUN = norm([0.52, 0.72, 0.46]);
    function get(name) {
      if (meshes[name]) return meshes[name];
      const thin = name.endsWith('~'), d = defs[thin ? name.slice(0, -1) : name]; if (!d) throw new Error('Thiếu mẫu 3D ' + name);
      const b = builder(d.seed, thin ? 0.55 : 1); d.make(b);
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), v = new Float32Array(b.v);
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o); });
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (const i of [4, 5]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 4) * 16); gl.vertexAttribDivisor(i, 1); }
      let r = 0; for (let i = 0; i < v.length; i += STRIDE) r = max(r, hypot(v[i], v[i + 1], v[i + 2]));
      return (meshes[name] = { vao, ib, n: v.length / STRIDE, mat: MAT[d.mat], soft: d.soft, far: d.far || 1e9, r, list: [], m: 0 });
    }

    const view = { q: 1, w: 0, h: 0 };
    let cam = null, slow = 0;
    // put trả về false khi vật ở ngoài tầm nhìn nên không cần vẽ.
    function put(name, x, y, z, s = 1, yaw = 0, pitch = 0, phase = 0, sy = 1) {
      if (cam && defs[name] && defs[name].mat === 'soft' && hypot(x - cam.eye[0], y - cam.eye[1], z - cam.eye[2]) > 13) name += '~'; // nhân vật ở xa dùng bản thưa
      const m = get(name);
      if (cam) { const dx = x - cam.eye[0], dy = y - cam.eye[1], dz = z - cam.eye[2], d = dx * cam.f[0] + dy * cam.f[1] + dz * cam.f[2], l = hypot(dx, dy, dz), q = m.r * s * max(1, sy); if (l - q > m.far || (d < -q - 12 && l - q > 14)) return false; }
      const i = m.m * 8, a = m.list; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = s; a[i + 4] = yaw; a[i + 5] = pitch; a[i + 6] = phase; a[i + 7] = sy; m.m++;
      return true;
    }
    function size(host) {
      const r = host.getBoundingClientRect(), k = min(2, devicePixelRatio || 1) * view.q, w = max(2, Math.round(r.width * k)), h = max(2, Math.round(r.height * k));
      view.w = host.clientWidth; view.h = host.clientHeight; // cỡ trong khung thiết kế, dùng để đặt nhãn
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function render(scene, dt, t) {
      for (const k in meshes) meshes[k].m = 0;
      const c = scene.frame(dt, t, put, view), asp = canvas.width / canvas.height, L = look(c.eye, c.at);
      cam = view.cam = { ...L, eye: c.eye, k: tan(c.fov / 2), asp };
      const vp = mul(persp(c.fov, asp, 0.3, 420), L.m);
      // Bóng nắng quanh chỗ đang nhìn, bám theo từng điểm ảnh để không rung.
      const S = c.shade || 26, LS = look([0, 0, 0], SUN.map((x) => -x)), g = (2 * S) / SM, sx = Math.round(dot(LS.r, c.at) / g) * g, sy = Math.round(dot(LS.u, c.at) / g) * g, sz = dot(LS.f, c.at);
      const lm = [...LS.m]; lm[12] = -sx; lm[13] = -sy; lm[14] = sz;
      const sp = mul(ortho(S, -90, 90), lm), all = Object.values(meshes).filter((m) => m.m);
      for (const m of all) { gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.list.length > m.m * 8 ? m.list.slice(0, m.m * 8) : m.list), gl.DYNAMIC_DRAW); }
      const draw = (m) => { gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.m); };
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(dark.p); gl.uniformMatrix4fv(dark.u.uVP, false, sp); gl.uniform1f(dark.u.uT, t);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); for (const m of all) if ((m.mat === 0 || m.mat >= 5) && !m.soft) draw(m); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      if (!c.bare) {
      gl.useProgram(sky.p); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.uniform3fv(sky.u.uF, L.f); gl.uniform3fv(sky.u.uR, L.r.map((x) => x * cam.k * asp)); gl.uniform3fv(sky.u.uU, L.u.map((x) => x * cam.k)); gl.uniform1f(sky.u.uT, t); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      }
      gl.useProgram(main.p); gl.uniformMatrix4fv(main.u.uVP, false, vp); gl.uniformMatrix4fv(main.u.uSP, false, sp); gl.uniform1f(main.u.uT, t); gl.uniform1f(main.u.uFog, c.bare ? 0 : c.fog || 0.0075); gl.uniform3fv(main.u.uE, c.eye); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(main.u.uS, 0);
      for (const m of all.sort((a, e) => (a.mat === 2) - (e.mat === 2) || (a.mat === 4) - (e.mat === 4))) {
        if (m.mat === 2) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
        if (m.mat === 4) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); }
        gl.uniform1i(main.u.uM, m.mat); draw(m);
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
      // Máy yếu thì giảm độ nét dần cho mượt.
      slow = slow * 0.96 + (dt > 0.034 ? 1 : 0) * 0.04; if (slow > 0.7 && view.q > 0.5) { view.q -= 0.12; slow = 0; }
    }
    view.spot = (x, y, z) => { if (!cam) return null; const d = [x - cam.eye[0], y - cam.eye[1], z - cam.eye[2]], f = dot(d, cam.f); return f < 0.3 ? null : { x: (dot(d, cam.r) / (f * cam.k * cam.asp) * 0.5 + 0.5) * view.w, y: (0.5 - dot(d, cam.u) / (f * cam.k) * 0.5) * view.h, d: f }; };
    view.ray = (px, py) => norm([0, 1, 2].map((i) => cam.f[i] + cam.r[i] * (px / view.w * 2 - 1) * cam.k * cam.asp + cam.u[i] * (1 - py / view.h * 2) * cam.k));
    // Điểm trên mặt đất mà ngón tay chỉ vào.
    view.ground = (px, py, height, reach = 140) => { const d = view.ray(px, py); for (let s = 1; s < reach; s += 0.25 + s * 0.01) { const p = [0, 1, 2].map((i) => cam.eye[i] + d[i] * s); if (p[1] <= height(p[0], p[2])) return p; } return null; };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R = null; if (canvas.isConnected) setTimeout(DM.reopen, 300); });
    return { canvas, gl, view, render, size, scene: null };
  }

  // Chụp một cảnh thành ảnh nền trong, dùng để làm ảnh thẻ.
  function shot(w, h, scene, t = 1.2) { R = R || create(); const c = R.canvas; c.width = w; c.height = h; R.view.w = w; R.view.h = h; R.render(scene, 0.016, t); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, 0, 0); redraw(); return o; }
  // Chụp xong thì vẽ lại cảnh đang mở ngay trước khi màn hình cập nhật, để không nháy hình vừa chụp.
  let due = false;
  function redraw() { if (due || !R.scene || !R.canvas.isConnected) return; due = true; const me = R; queueMicrotask(() => { due = false; const host = me.canvas.parentElement; if (!me.scene || !host) return; me.size(host); if (me.view.w) me.render(me.scene, 0, me.t || 0); }); }

  function attach(host, scene) {
    try { R = R || create(); } catch (e) { console.error(e); R = null; }
    if (!R) { host.innerHTML = '<div class="g3-none">Máy hoặc trình duyệt này không mở được cảnh 3D. Hãy cập nhật trình duyệt rồi thử lại.</div>'; return null; }
    const me = R; me.scene = scene; host.prepend(me.canvas);
    let last = performance.now(), t = 0;
    (function loop(now) {
      if (me.scene !== scene || !host.isConnected) { if (scene.end) scene.end(); return; }
      requestAnimationFrame(loop);
      const dt = min(0.1, max(0, (now - last) / 1000 || 0)); last = now; t += dt; me.t = t;
      me.size(host); if (me.view.w) me.render(scene, dt, t);
    })(last);
    pointers(host, scene, me.view);
    return me.view;
  }

  // Chạm, kéo, chụm hai ngón, lăn chuột trên cảnh. Nút nằm đè lên cảnh không bị ảnh hưởng.
  function pointers(host, scene, view) {
    const on = new Map(); let moved = 0, gap = 0;
    const scale = () => host.getBoundingClientRect().width / host.clientWidth || 1;
    host.onpointerdown = (e) => { if (e.target.nodeName !== 'CANVAS') return; on.set(e.pointerId, [e.clientX, e.clientY]); host.setPointerCapture(e.pointerId); if (on.size === 1) moved = 0; gap = 0; };
    host.onpointermove = (e) => {
      const p = on.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; on.set(e.pointerId, [e.clientX, e.clientY]); moved += abs(dx) + abs(dy);
      if (on.size === 2) { const [a, b] = [...on.values()], g = hypot(a[0] - b[0], a[1] - b[1]); if (gap && scene.zoom) scene.zoom(gap / g); gap = g; } else if (moved > 8 && scene.drag) scene.drag(dx / scale(), dy / scale());
    };
    host.onpointerup = (e) => { if (!on.delete(e.pointerId) || moved > 8 || !scene.tap) return; const r = host.getBoundingClientRect(), k = scale(); scene.tap((e.clientX - r.left) / k, (e.clientY - r.top) / k, view); };
    host.onpointercancel = (e) => on.delete(e.pointerId);
    host.onwheel = (e) => { if (scene.zoom && scene.wheel) { e.preventDefault(); scene.zoom(e.deltaY > 0 ? 1.1 : 0.9); } };
  }

  // Nhãn HTML bám theo vật thể. put(khóa, điểm 3D, nội dung an toàn, tùy chọn) mỗi khung hình, done() giấu nhãn không còn dùng.
  function labels(host) {
    const box = document.createElement('div'), live = new Map(); box.className = 'g3-labels'; host.append(box);
    return {
      put(view, key, x, y, z, html, { cls = '', act = '', arg = '', href = '', far = 1e9, small = 0, shy = false } = {}) {
        const p = view.spot(x, y, z); if (!p || p.d > far || p.x < -60 || p.x > view.w + 60 || p.y < -30 || p.y > view.h + 40) return;
        let q = live.get(key); const tag = act ? 'button' : href ? 'a' : 'div';
        if (!q || q.tag !== tag) { if (q) q.el.remove(); q = { tag, el: document.createElement(tag) }; box.append(q.el); live.set(key, q); }
        if (q.html !== html) { q.html = html; q.el.innerHTML = DM.page(html); q.w = 0; }
        if (q.cls !== cls) q.el.className = 'g3-label ' + (q.cls = cls);
        if (q.act !== act + arg) { q.act = act + arg; if (act) { q.el.dataset.act = act; q.el.dataset.arg = arg; } } if (href && q.href !== href) q.el.href = q.href = href;
        q.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)${small ? ` scale(${min(1, max(0.62, small / p.d)).toFixed(2)})` : ''}`; q.el.style.zIndex = 9999 - Math.round(p.d * 10); q.on = true; q.x = p.x; q.y = p.y; q.d = p.d; q.shy = shy;
      },
      // Tên người chơi chồng lên nhau thì chỉ giữ người đứng gần máy quay hơn.
      done() {
        const kept = []; for (const q of [...live.values()].filter((x) => x.on).sort((a, b) => a.shy - b.shy || a.d - b.d)) { if (!q.w) { q.w = q.el.offsetWidth || 60; q.h = q.el.offsetHeight || 30; } const hide = q.shy && kept.some((k) => abs(k.x - q.x) < (k.w + q.w) / 2 && k.y - k.h < q.y && q.y - q.h < k.y); if (hide !== !!q.hide) { q.hide = hide; q.el.style.visibility = hide ? 'hidden' : ''; } if (!hide) kept.push(q); }
         for (const [k, q] of live) { if (!q.on) { q.el.remove(); live.delete(k); } q.on = false; } }
    };
  }
  return { mesh, attach, labels, shot, rgb, shade, blend, defs };
})();

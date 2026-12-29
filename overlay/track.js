// 맵이 확대되거나 밀렸을 때 글자를 다시 읽지 않고, 직전 화면의 노드 그림이 어디로 갔는지 찾아 맵 위치를 바로 맞춘다
const TRACK = (() => {
  const W = 640, H = 360, W2 = 320, H2 = 180, ZOOM = [0.14, 0.24]; // 게임의 확대 단계는 두 가지다 (칸 간격 / 화면 높이)
  // 큰 밝기 변화를 빼고 윤곽만 남긴다
  function flat(g, w, h, r) {
    const S = new Float64Array((w + 1) * (h + 1)), o = new Float32Array(w * h); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + s; } }
    for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const c = Math.max(0, x - r), d = Math.min(w, x + r + 1); o[y * w + x] = g[y * w + x] - (S[b * (w + 1) + d] - S[a * (w + 1) + d] - S[b * (w + 1) + c] + S[a * (w + 1) + c]) / ((b - a) * (d - c)); } } return o;
  }
  const half = g => { const o = new Float32Array(W2 * H2); for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const i = y * 2 * W + x * 2; o[y * W2 + x] = (g[i] + g[i + 1] + g[i + W] + g[i + W + 1]) / 4; } return o; };
  const gray = d => { const o = new Float32Array(W * H); for (let i = 0; i < o.length; i++) o[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; return o; };
  const at = (g, w, h, x, y) => { x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const a = x | 0, b = y | 0, u = x - a, v = y - b, i = b * w + a; return (g[i] * (1 - u) + g[i + 1] * u) * (1 - v) + (g[i + w] * (1 - u) + g[i + w + 1] * u) * v; };
  // 옛 화면에서 노드 하나의 그림과 이름을 떼어 낸다. s: 새 화면에서의 배율
  function patch(g, w, h, X, Y, p, s, step) {
    const P = [], x0 = -Math.round(0.25 * p * s), y0 = -Math.round(0.2 * p * s), y1 = Math.round(0.31 * p * s); let m = 0; for (let y = y0; y <= y1; y += step) for (let x = x0; x <= -x0; x += step) { const v = at(g, w, h, X + x / s, Y + y / s); P.push([x, y, v]); m += v; }
    m /= P.length; let e = 0; for (const q of P) { q[2] -= m; e += q[2] * q[2]; } e = Math.sqrt(e); if (e < 4 * Math.sqrt(P.length)) return null; for (const q of P) q[2] /= e; return { n: P.length, x: Int16Array.from(P, q => q[0]), y: Int16Array.from(P, q => q[1]), v: Float32Array.from(P, q => q[2]), x0, y0, y1 };
  }
  const ncc = (g, w, P, X, Y) => { let a = 0, b = 0, c = 0; for (let i = 0; i < P.n; i++) { const v = g[(Y + P.y[i]) * w + X + P.x[i]]; a += v; b += v * v; c += v * P.v[i]; } const e = b - a * a / P.n; return e < 9 * P.n ? 0 : c / Math.sqrt(e); };
  // 상단 정보, 하단 바, 확대 버튼 자리는 맵이 아니다
  const map = (x, y, right) => x > 0.02 && x < right && y > 0.085 && y < 0.86 && !(x < 0.07 && y > 0.62) && !(x > 0.86 && y < 0.24);
  function find(old, m, now) {
    const G = m.geo, right = m.panel ? (m.rx || 0.72) - 0.01 : 0.985, N = Object.keys(m.nodes).filter(k => m.nodes[k] !== 'emp' && k !== m.pos).map(k => { const [x, y] = k.split(',').map(Number); return { k, x, y, u: G.ox + x * G.px, v: G.oy - y * G.py }; }).filter(n => map(n.u, n.v, right)); if (N.length < 3) return null;
    const a = flat(old, W, H, 14), b = flat(now, W, H, 14), a2 = half(a), b2 = half(b); let best = null, second = 0; const rx = N.reduce((q, n) => q + n.x, 0) / N.length, ry = N.reduce((q, n) => q + n.y, 0) / N.length; // 화면 밖 원점 대신 노드 한가운데를 기준으로 센다
    const same = ZOOM.reduce((q, z) => Math.abs(z - G.py) < Math.abs(q - G.py) ? z : q);
    for (const z of ZOOM) {
      const s = z / same, p = G.py * H2, st = z > 0.2 ? 3 : 2, acc = new Float32Array(W2 * 3 * H2 * 3), cnt = new Float32Array(acc.length), off = (tx, ty) => (ty + H2) * W2 * 3 + tx + W2;
      for (const n of N) { const P = n.P = patch(a2, W2, H2, n.u * W2, n.v * H2, p, s, st); if (!P) continue; const cx = Math.round((n.x - rx) * G.px * s * W2), cy = Math.round((ry - n.y) * G.py * s * H2);
        for (let Y = Math.ceil(0.09 * H2); Y < 0.85 * H2; Y += 2) for (let X = Math.ceil(0.02 * W2); X < 0.98 * W2; X += 2) { if (X + P.x0 < 0 || X - P.x0 >= W2 || Y + P.y0 < 0 || Y + P.y1 >= H2) continue; const v = ncc(b2, W2, P, X, Y), i = off((X - cx) & ~1, (Y - cy) & ~1); if (i < 0 || i >= acc.length || X - cx < -W2 || X - cx >= W2 * 2) continue; acc[i] += v > 0.3 ? v : -0.12; cnt[i]++; } }
      const top = []; for (let i = 0; i < acc.length; i++) if (acc[i] > 0.9) top.push(i); top.sort((q, r) => acc[r] - acc[q]);
      for (const i of top.slice(0, 400)) { const ty = (i / (W2 * 3) | 0) - H2, tx = i % (W2 * 3) - W2, v = acc[i]; if (best && best.s === s && Math.abs(best.tx - tx) < 7 && Math.abs(best.ty - ty) < 7) continue; if (!best || v > best.v) { if (best) second = Math.max(second, best.v); best = { v, s, z, tx, ty, n: cnt[i] }; } else second = Math.max(second, v); }
    }
    if (!best) return null;
    // 노드마다 정확한 자리를 다시 찾아 위치와 간격을 맞춘다
    const s = best.s, p = G.py * H, F = []; for (const n of N) { const P = patch(a, W, H, n.u * W, n.v * H, p, s, 2); if (!P) continue; const ex = Math.round((best.tx + (n.x - rx) * G.px * s * W2) * 2), ey = Math.round((best.ty + (ry - n.y) * G.py * s * H2) * 2); if (!map(ex / W, ey / H, 0.985)) continue; let q = [-1, 0, 0]; const C = {}, f = (x, y) => C[x + ',' + y] ??= x + P.x0 < 0 || x - P.x0 >= W || y + P.y0 < 0 || y + P.y1 >= H ? -1 : ncc(b, W, P, x, y);
      for (let y = ey - 7; y <= ey + 7; y++) for (let x = ex - 7; x <= ex + 7; x++) { const v = f(x, y); if (v > q[0]) q = [v, x, y]; } n.c = q[0]; if (q[0] < 0.55) continue; const [c, x, y] = q, sub = (l, r) => { const d = l + r - 2 * c; return d < -1e-6 ? Math.max(-0.5, Math.min(0.5, (l - r) / (2 * d))) : 0; }; F.push({ x: n.x, y: n.y, X: (x + sub(f(x - 1, y), f(x + 1, y))) / W, Y: (y + sub(f(x, y - 1), f(x, y + 1))) / H, w: c }); }
    const px = G.px * s, py = G.py * s, med = l => l.sort((q, r) => q - r)[l.length >> 1]; if (F.length < 3) return { v: best.v, second, few: F.length, z: best.z }; const mx = med(F.map(f => f.X - f.x * px)), my = med(F.map(f => f.Y + f.y * py)), K = F.filter(f => Math.abs(f.X - f.x * px - mx) < 0.006 && Math.abs(f.Y + f.y * py - my) < 0.01); if (K.length < 3) return { v: best.v, second, few: K.length, z: best.z };
    const avg = f => K.reduce((q, r) => q + f(r) * r.w, 0) / K.reduce((q, r) => q + r.w, 0), ox = avg(f => f.X - f.x * px), oy = avg(f => f.Y + f.y * py);
    return { geo: { ...G, ox, oy, px, py, ...(G.ch ? { ch: G.ch * (0.0101 + 0.046 * py) / (0.0101 + 0.046 * G.py) } : {}) }, v: best.v, second, side: N.some(n => ox + n.x * px > (m.rx || 0.72) && ox + n.x * px < 0.97 && oy - n.y * py > 0.26 && oy - n.y * py < 0.84 && !(n.c >= 0.5)), hit: K.length, of: best.n, z: best.z, ok: K.length >= Math.max(3, best.n * 0.55) && best.v > second * 1.25 };
  }
  return { find, gray, W, H };
})();

// 끌어 내려야 다 보이는 목록(이동 방식, 부품 상자)을 여러 번 읽어 하나로 잇는다. 같은 가공품이 두 줄이면 두 개로 센다
const LIST = (() => {
  const GAP = 45000; let S = {};
  const reset = k => { if (k) delete S[k]; else S = {}; };
  // rows: [{ id, n, x, y }] 화면에 보이는 줄. y는 화면 높이를 1로 한 값. lo~hi: 목록이 보이는 범위. moved: 마지막으로 읽은 뒤 그림으로 잰 움직임(모르면 null)
  function add(kind, rows, lo, hi, moved, now) {
    let s = S[kind]; if (!rows.length) return s ? out(s) : null; if (!s || now - s.at > GAP) s = S[kind] = { rows: [], off: 0, gap: false, at: now, hi: -9, lo: 9 };
    const near = (a, b) => Math.abs(a.x - b.x) < 0.05 && Math.abs(a.y - b.y) < 0.022;
    if (s.rows.length) {
      const cand = [s.off]; if (moved != null) cand.push(s.off + moved); for (const r of rows) for (const q of s.rows) if (q.id === r.id && Math.abs(q.x - r.x) < 0.05) cand.push(q.y - r.y);
      let best = null; const guess = moved != null ? s.off + moved : s.off;
      for (const o of cand) { let hit = 0, bad = 0; for (const r of rows) { const q = s.rows.find(q => near(q, { x: r.x, y: r.y + o })); if (q) q.id === r.id ? hit++ : bad++; else if (r.y + o > s.lo + 0.02 && r.y + o < s.hi - 0.02) bad += 0.7; } for (const q of s.rows) if (q.y - o > lo + 0.03 && q.y - o < hi - 0.03 && !rows.some(r => near(q, { x: r.x, y: r.y + o }))) bad += 0.7; const v = hit - 1.5 * bad - Math.min(0.9, Math.abs(o - guess) * (moved != null ? 6 : 0.8)); if (!best || v > best.v) best = { v, o, hit }; }
      if (best.hit) s.off = best.o; else if (moved != null) s.off += moved; else { const n = S[kind] = { rows: [], off: 0, gap: true, at: now, hi: -9, lo: 9, old: s.rows }; s = n; } // 겹치는 줄이 없으면 이어 붙일 수 없다
    }
    for (const r of rows) { const p = { ...r, y: r.y + s.off }, q = s.rows.find(q => near(q, p)); if (!q) s.rows.push(p); else { if (q.id !== p.id) { q.miss = (q.miss || 0) + 1; if (q.miss > 1) { q.id = p.id; q.n = p.n; q.miss = 0; } } else { q.miss = 0; if (p.n != null) q.n = p.n; } } }
    s.rows.sort((a, b) => a.y - b.y || a.x - b.x); s.lo = Math.min(s.lo, lo + s.off); s.hi = Math.max(s.hi, hi + s.off); s.at = now; return out(s);
  }
  const out = s => ({ rows: s.rows.map(r => ({ id: r.id, n: r.n })), gap: s.gap, count: s.rows.length });
  // 세로로 얼마나 움직였는지 그림으로 잰다. a, b: 640x360 밝기, x0~x1, y0~y1: 목록 자리(비율). 확실하지 않으면 null
  function shift(a, b, x0, x1, y0, y1) {
    const W = TRACK.W, H = TRACK.H, X0 = Math.round(x0 * W), n = 20, bw = (x1 - x0) * W / n, Y0 = Math.round(y0 * H), Y1 = Math.round(y1 * H), h = Y1 - Y0, P = g => { const o = new Float32Array(n * h); for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let x = Math.round(X0 + i * bw); x < X0 + (i + 1) * bw; x += 2) { s += g[(Y0 + y) * W + x]; c++; } o[y * n + i] = s / c; } return o; };
    const p = P(a), q = P(b); let best = null, at0 = 0, sum = 0, cnt = 0; const cost = d => { let s = 0, c = 0; for (let y = Math.max(0, d); y < Math.min(h, h + d); y++) for (let i = 0; i < n; i++) { s += Math.abs(p[y * n + i] - q[(y - d) * n + i]); c++; } return s / c; };
    for (let d = -Math.floor(h * 0.7); d <= h * 0.7; d++) { const v = cost(d); if (!d) at0 = v; sum += v; cnt++; if (!best || v < best.v) best = { v, d }; } if (at0 < 1.2) return 0; return best.v < 6 && best.v < sum / cnt * 0.45 ? best.d / H : null;
  }
  return { add, reset, shift };
})();
if (typeof module !== 'undefined') module.exports = { ...TRACK, LIST };

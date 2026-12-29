// 맵 화면 읽기: 층 이름 → 노드 이름의 격자 → 맵 모양 → 현재 위치, 행동력, 가공품
const MAPREAD = (() => {
  const FLOORS = [[1, '볼리바르 표층'], [2, '감미로운 상처'], [2, '달콤한 상처'], [3, '핏빛의 공맥'], [4, '희생자의 부패'], [5, '카데호의 머리'], [6, '원류 교차지점'], [7, '미태동의 요람']];
  const FREE = 7; // 모양이 정해져 있지 않아 화면에서 칸과 길을 직접 읽는 구역
  const NODES = { unk: '미지의 신비', haz: '미지의 위협', fight: '작전', emg: '긴급 작전', root: '이상원', enc: '우연한 만남', wish: '소원성취', shop: '교활한 상인', secret: '비경 상인', view: '부감 포인트', aid: '긴급 전력', safe: '안전한 곳', gain: '득과 실', ahead: '앞서 출발', narrow: '외나무다리', wonder: '기이한 공간', base: '주민 거점', fate: '운명의 암시', port: '비밀통로', end: '험로의 끝', trail: '험로의 샛길', boss: '험난한 길', emp: '숲속 공터' };
  const ITEMS = { remote: '간이 리모컨', prin: '구조적 원리', pack: '일회용 제트팩', snow: '엄마의 녹은 눈', spring: '헤비 스프링', eng: '표준 엔진', exo: '외골격 시제품', hover: '에어쿠션 안장', wheel: '폐기된 바퀴', leg: '폐기된 의족', tent: '캔낫의 촉수', pig: '꼬마 팔계' };
  const PITCH = [0.13995, 0.2399]; // 화면 높이에 대한 칸 간격(축소, 확대)
  let maps = null, near, marks;
  function init(m, nearest, mk) {
    near = nearest; marks = mk; maps = {};
    for (const L in m) for (const k in m[L]) { const cells = new Set(), e = m[L][k].e; for (let i = 0; i < e.length; i += 2) cells.add(parseInt(e[i], 16) + ',' + parseInt(e[i + 1], 16)); const a = [...cells].map(c => c.split(',').map(Number)); const roads = new Set(); for (let i = 0; i < e.length; i += 4) { const h = [...e.slice(i, i + 4)].map(c => parseInt(c, 16)); roads.add(h[0] < h[2] || h[0] === h[2] && h[1] <= h[3] ? h[0] + ',' + h[1] + '|' + h[2] + ',' + h[3] : h[2] + ',' + h[3] + '|' + h[0] + ',' + h[1]); } (maps[L] ||= []).push({ k: +k, roads, cells, a, W: Math.max(...a.map(c => c[0])), H: Math.max(...a.map(c => c[1])), s: m[L][k].s && m[L][k].s.join(), end: new Set((m[L][k].f.end || []).map(String)), boss: new Set((m[L][k].f.boss || []).map(String)) }); }
  }
  const pick = (t, table, r) => near(t, table, r);
  // 화면이 16:9보다 길면(휴대폰) 게임 메뉴는 크기를 그대로 두고 모서리나 가운데에 붙는다. 16:9에서는 W * f와 같다
  const VW = (W, H) => Math.min(W, H * 16 / 9), RX = (W, H, f) => W - (1 - f) * VW(W, H), CX = (W, H, f) => W / 2 + (f - 0.5) * VW(W, H), LX = (W, H, f) => f * VW(W, H);
  function floorOf(texts, W, H) { for (const t of texts) if (t.y < H * 0.045 && t.x > CX(W, H, 0.38) && t.x < CX(W, H, 0.62)) { const f = pick(t.s, FLOORS.map(f => f[1]), 0.34); if (f) return FLOORS.find(x => x[1] === f)[0]; } return 0; }
  const off = t => t === 'end' || t === 'boss' || t === 'trail' ? 0.37 : 0.225;
  function lattice(labels, H) {
    let best = null;
    // 두 배율을 먼저 보고, 맞지 않으면 그 사이 배율도 찾는다
    for (const q of [...PITCH, ...Array.from({ length: 58 }, (_, i) => 0.13 + i * 0.002)]) { if (best && best.inl.length >= labels.length * 0.8 && best.inl.length >= 4) break; const p = q * H, P = labels.map(l => ({ ...l, ny: l.y - off(l.t) * p }));
      for (const a of P) { const inl = P.filter(l => { const dx = (l.x - a.x) / p, dy = (l.ny - a.ny) / p; return Math.abs(dx - Math.round(dx)) < 0.15 && Math.abs(dy - Math.round(dy)) < 0.09; }); if (!best || inl.length > best.inl.length) best = { p, a, inl }; } }
    if (!best || best.inl.length < 4) return null;
    // 가까운 이름부터 넓혀 가며 간격과 위치를 최소제곱으로 다듬는다
    let { p, a } = best, ox = a.x, oy = a.ny, use = best.inl.map(l => ({ l, c: Math.round((l.x - ox) / p), r: Math.round((oy - l.ny) / p) }));
    for (let k = 0; k < 3; k++) { let n = 0, sc = 0, sd = 0, sx = 0, sy = 0, cc = 0, cx = 0; const mc = use.reduce((q, u) => q + u.c, 0) / use.length, md = use.reduce((q, u) => q + off(u.l.t) - u.r, 0) / use.length, mx = use.reduce((q, u) => q + u.l.x, 0) / use.length, my = use.reduce((q, u) => q + u.l.y, 0) / use.length;
      for (const u of use) { const d = off(u.l.t) - u.r; cc += (u.c - mc) ** 2 + (d - md) ** 2; cx += (u.c - mc) * (u.l.x - mx) + (d - md) * (u.l.y - my); } if (cc > 0) { const q = cx / cc; if (Math.abs(q / p - 1) < 0.08) p = q; } ox = mx - mc * p; oy = my - md * p;
      use = labels.map(l => { const x = (l.x - ox) / p, y = (oy - l.y) / p + off(l.t), c = Math.round(x), r = Math.round(y); return { l, c, r, ok: Math.abs(x - c) < 0.15 && Math.abs(y - r) < 0.1 }; }).filter(u => u.ok); if (use.length < 4) return null; }
    return { p, ox, oy, pts: use.map(u => ({ t: u.l.t, c: u.c, r: u.r })) };
  }
  // 이름이 몇 개만 보일 때: 이미 아는 맵에 맞춰 본다
  function register(labels, I, H, hint, right) {
    const m = hint && (maps[hint.L] || []).find(m => m.k === hint.k); if (!m || !labels.length) return null; const c2 = [], ok = (a, b) => !a || a === b || a === 'unk' || a === 'haz' || a === 'roam';
    for (const q of PITCH) { const p = q * H; for (const l of labels) for (const [cx, cy] of m.a) { if (!ok(hint.nodes[cx + ',' + cy], l.t)) continue; const ox = l.x - cx * p, oy = l.y - off(l.t) * p + cy * p; if (c2.some(c => c.p === p && Math.abs(c.ox - ox) < 0.2 * p && Math.abs(c.oy - oy) < 0.2 * p)) continue; let s = 0; const pts = [];
      for (const t of labels) { const x = (t.x - ox) / p, y = (oy - (t.y - off(t.t) * p)) / p, X = Math.round(x), Y = Math.round(y), k = X + ',' + Y; if (Math.abs(x - X) < 0.15 && Math.abs(y - Y) < 0.1 && m.cells.has(k)) { const h = hint.nodes[k]; s += h === t.t ? 4 : ok(h, t.t) ? 1.5 : -4; pts.push({ t: t.t, c: X, r: Y }); } else s -= 4; }
      for (const [x, y] of m.a) { const k = x + ',' + y, X = ox + x * p, Y = oy - y * p; if (X < 40 || X > Math.min(right, I.width) - 40 || Y < H * 0.1 || Y > H * 0.82 || pts.some(q => q.c === x && q.r === y)) continue; const h = hint.nodes[k], v = ring(I, X, Y, H); if (h === 'emp' || h === 'roam') s += v > 14 ? 1.5 : v < 4 ? -1 : 0; else if (h) s -= 0.7; const w = person(I, X, Y, p); if (w > 0.35) s += 2; }
      c2.push({ p, ox, oy, pts, s }); } }
    for (const c of c2) if (c.pts.length) { let ex = 0, ey = 0; for (const t of labels) { const x = (t.x - c.ox) / c.p, y = (c.oy - (t.y - off(t.t) * c.p)) / c.p; if (Math.abs(x - Math.round(x)) < 0.15 && Math.abs(y - Math.round(y)) < 0.1) { ex += x - Math.round(x); ey += y - Math.round(y); } } c.ox += ex / c.pts.length * c.p; c.oy -= ey / c.pts.length * c.p; }
    c2.sort((a, b) => b.s - a.s); const b = c2[0], n = c2[1]; return b && b.pts.length && b.s > (b.pts.length < 2 ? 6 : 4) && (!n || b.s - n.s > (b.pts.length < 2 ? 5 : 2.5)) ? { ...b, reg: m, gap: n ? b.s - n.s : 99 } : null;
  }
  const lum = (I, x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= I.width || y >= I.height) return 0; const i = (y * I.width + x) * 4; return (I.data[i] + I.data[i + 1] + I.data[i + 2]) / 3; };
  // 빈칸 점: 밝은 고리가 안쪽과 바깥쪽보다 밝다
  function ring(I, x, y, H) {
    let best = -99; const u = H / 720;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) for (const R of [6.5, 9]) { let on = 0, out = 0, lo = 255, n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), v = lum(I, x + dx * u + c * R * u, y + dy * u + s * R * u); on += v; lo = Math.min(lo, v); out += lum(I, x + dx * u + c * (R + 5) * u, y + dy * u + s * (R + 5) * u); } best = Math.max(best, (on - out) / n * 0.6 + (lo - out / n) * 0.4); }
    return best;
  }
  // 두 칸 사이에 길이 있을 확률. 양옆 배경을 직선으로 이어 놓고, 가운데에 그보다 밝거나 덜 물든 띠가 이어지는지 본다
  const EW = [-0.044131, 0.14718, -0.0068648, 0.051449, -1.0736, 9.8932, -1.0455, 0.088353, 2.3547, 0.08393, 0.34118, 8.7043, 0.28732, 0.4255, -1.6797, 0.41364, 0.50515], EB = -4.5853, GK = {};
  const gauss = (A, T, S, st, ss) => { const kern = s => GK[s] ||= (() => { const r = Math.floor(4 * s + 0.5), k = []; let m = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-0.5 * i * i / s / s); k.push(v); m += v; } return k.map(v => v / m); })(), rf = (i, n) => { while (i < 0 || i >= n) i = i < 0 ? -i - 1 : 2 * n - 1 - i; return i; }; const k1 = kern(st), r1 = k1.length >> 1, k2 = kern(ss), r2 = k2.length >> 1, B = new Float64Array(T * S), C = new Float64Array(T * S);
    for (let i = 0; i < T; i++) for (let j = 0; j < S; j++) { let v = 0; for (let q = -r1; q <= r1; q++) v += k1[q + r1] * A[rf(i + q, T) * S + j]; B[i * S + j] = v; } for (let i = 0; i < T; i++) for (let j = 0; j < S; j++) { let v = 0; for (let q = -r2; q <= r2; q++) v += k2[q + r2] * B[i * S + rf(j + q, S)]; C[i * S + j] = v; } return C; };
  function path(I, x1, y1, x2, y2, p) {
    const T = 25, S = 33, N = T * S, D = I.data, W = I.width, H = I.height, dx = (x2 - x1) / p, dy = (y2 - y1) / p, ch = [0, 1, 2].map(() => new Float64Array(N)); let L = new Float64Array(N);
    for (let i = 0; i < T; i++) for (let j = 0; j < S; j++) { const t = 0.27 + 0.46 * i / (T - 1), s = -0.2 + 0.4 * j / (S - 1), x = Math.max(0, Math.min(W - 1, x1 + (x2 - x1) * t - dy * s * p)), y = Math.max(0, Math.min(H - 1, y1 + (y2 - y1) * t + dx * s * p)), X = Math.floor(x), Y = Math.floor(y), X2 = Math.min(W - 1, X + 1), Y2 = Math.min(H - 1, Y + 1), a = x - X, b = y - Y, q = i * S + j;
      for (let c = 0; c < 3; c++) ch[c][q] = (D[(Y * W + X) * 4 + c] * (1 - a) + D[(Y * W + X2) * 4 + c] * a) * (1 - b) + (D[(Y2 * W + X) * 4 + c] * (1 - a) + D[(Y2 * W + X2) * 4 + c] * a) * b; L[q] = (ch[0][q] + ch[1][q] + ch[2][q]) / 3; }
    const C = ch.map(v => gauss(v.map((u, q) => u - L[q]), T, S, 1, 1)); L = gauss(L, T, S, 1, 1); const L2 = gauss(L, T, S, 2, 2), med = (A, i, o) => [0, 1, 2, 3, 4].map(k => A[i * S + o + k]).sort((a, b) => a - b)[2], mk = () => new Float64Array(N), d = mk(), ds = mk(), ad = mk(), cd = mk(); let nz = 0, bl = 0, bc = 0;
    for (let i = 0; i < T; i++) { const l0 = med(L, i, 0), l1 = med(L, i, S - 5), c0 = C.map(A => med(A, i, 0)), c1 = C.map(A => med(A, i, S - 5)); for (let j = 0; j < S; j++) { const q = i * S + j, w = j / (S - 1), g = l0 * (1 - w) + l1 * w; let sa = 0, sb = 0, df = 0; for (let c = 0; c < 3; c++) { const v = C[c][q], u = c0[c] * (1 - w) + c1[c] * w; sa += v * v; sb += u * u; df += (v - u) ** 2; } d[q] = L[q] - g; ad[q] = Math.abs(d[q]); ds[q] = Math.sqrt(sb) - Math.sqrt(sa); cd[q] = Math.sqrt(df); nz += Math.abs(L[q] - L2[q]); bl += g; bc += Math.sqrt(sb); } }
    nz = nz / N + 1; bl /= N; bc /= N; const box = A => gauss(A, T, S, 1.5, 1.6), n = S - 10, dp = M => { let R = Array.from({ length: n }, (_, j) => M[5 + j]); for (let i = 1; i < T; i++) R = R.map((_, j) => { let b = -1e9; for (let s = -2; s <= 2; s++) if (j - s >= 0 && j - s < n) b = Math.max(b, R[j - s] - Math.abs(s) * 0.6); return b + M[i * S + 5 + j]; }); return Math.max(...R) / T; }, low = M => { const v = []; for (let i = 0; i < T; i++) { let b = -1e9; for (let j = 5; j < S - 5; j++) b = Math.max(b, M(i, j)); v.push(b); } return v.sort((a, b) => a - b)[T >> 2]; };
    const bd = box(d), bs = box(ds), dl = dp(bd), sl = dp(bs), al = dp(box(ad)), sc = low((i, j) => bd[i * S + j]), sd = low((i, j) => bs[i * S + j]), ge = low((i, j) => j < S - 6 ? Math.abs(L[i * S + j + 1] - L[i * S + j]) : 0);
    const f = [dl, sl, al, dp(box(cd)), dl / (bl + 10), sl / (bc + 4), al / (bl + 10), sc, sc / (bl + 10), sd, ge, ge / (bl + 10), dl / nz, bl / 50, bc / 20, Math.log1p(Math.max(dl, 0)), Math.log1p(Math.max(al, 0))];
    if (path.dbg) path.f = f; path.dark = bl; return 1 / (1 + Math.exp(-(f.reduce((s, v, i) => s + v * EW[i], 0) + EB)));
  }
  // 한 칸에서 옆 칸으로 가는 길이 배경보다 얼마나 밝은지
  function glow(I, x, y, dx, dy, p, up) {
    const R = []; for (let i = 0; i < 14; i++) { const t = up ? 0.4 + 0.22 * i / 13 : 0.38 + 0.28 * i / 13, cx = x + dx * t * p, cy = y + dy * t * p; let m = 0; const bg = []; for (let j = 0; j <= 40; j++) { const s = (-0.2 + j * 0.01) * p, v = lum(I, cx + (dy ? s : 0), cy + (dx ? s : 0)); if (j < 7 || j > 33) bg.push(v); else if (j >= 8 && j < 33) m = Math.max(m, v); } bg.sort((a, b) => a - b); R.push(m - bg[7]); }
    return R.sort((a, b) => a - b)[7];
  }
  // 모양을 모르는 구역: 이름과 빈칸 고리로 칸을, 밝은 띠로 길을 찾는다. 앞서 본 화면과 겹치는 이름으로 좌표를 맞춘다
  function free(labels, texts, I, L, hint, panel, right, seenAt) {
    const W = I.width, H = I.height, out = { L, k: 1, free: true, panel, items: panel ? itemsOf(texts, W, H, I) : null }; let g = lattice(labels, H), old = hint && hint.L === L && hint.cells ? hint : null;
    if (!g && old) { const m = { k: 1, a: old.cells.map(c => c.split(',').map(Number)), cells: new Set(old.cells) }; maps[L] = [m]; g = register(labels, I, H, { ...old, k: 1 }, right); } if (!g) return { ...out, fail: 'lattice ' + labels.length };
    const X = c => g.ox + c * g.p, Y = r => g.oy - r * g.p, cs = new Map(g.pts.map(q => [q.c + ',' + q.r, q.t])), xs = g.pts.map(q => q.c), ys = g.pts.map(q => q.r), x0 = Math.min(...xs) - 3, x1 = Math.max(...xs) + 3, y0 = Math.min(...ys) - 3, y1 = Math.max(...ys) + 3;
    for (let c = x0; c <= x1; c++) for (let r = y0; r <= y1; r++) { const k = c + ',' + r; if (cs.has(k) || !seenAt(X(c), Y(r), g.p)) continue; if (ring(I, X(c), Y(r), H) > 14 || person(I, X(c), Y(r), g.p) > 0.4) cs.set(k, 'emp'); }
    // 어느 칸과도 이웃하지 않는 빈칸은 잡티로 본다
    const near4 = k => { const [c, r] = k.split(',').map(Number); return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (c + a) + ',' + (r + b)); }; for (const [k, t] of [...cs]) if (t === 'emp' && !near4(k).some(n => cs.has(n))) cs.delete(k);
    let dx = 6 - Math.min(...xs), dy = 4 - Math.min(...ys); if (g.reg) dx = dy = 0; else if (old) { const vote = {}; for (const [k, t] of cs) { const [c, r] = k.split(',').map(Number); for (const o in old.nodes) { const u = old.nodes[o]; if (u !== t) continue; const [a, b] = o.split(',').map(Number), q = (a - c) + ',' + (b - r); vote[q] = (vote[q] || 0) + (t === 'emp' ? 0.3 : t === 'unk' || t === 'haz' ? 0.7 : 2); } } const s = Object.entries(vote).sort((a, b) => b[1] - a[1]); if (s.length && s[0][1] >= 3 && (!s[1] || s[0][1] > s[1][1] * 1.15)) [dx, dy] = s[0][0].split(',').map(Number); else if (s.length) out.moved = true; }
    const id = (c, r) => (c + dx) + ',' + (r + dy), nodes = {}, edges = []; for (const [k, t] of cs) { const [c, r] = k.split(',').map(Number); nodes[id(c, r)] = t; for (const [a, b] of [[1, 0], [0, 1]]) if (cs.has((c + a) + ',' + (r + b))) edges.push([id(c, r), id(c + a, r + b), +path(I, X(c), Y(r), X(c + a), Y(r + b), g.p).toFixed(2)]); }
    const ppl = [...cs.keys()].map(k => { const [c, r] = k.split(',').map(Number); return { k: id(c, r), v: person(I, X(c), Y(r), g.p) }; }).sort((a, b) => b.v - a.v), pos = ppl[0].v > 0.3 && (!ppl[1] || ppl[0].v > ppl[1].v * 1.4) ? ppl[0].k : null, mk = {}, vis = Object.keys(nodes); for (const k of cs.keys()) { const [c, r] = k.split(',').map(Number), [v, n] = mark(I, X(c), Y(r), g.p, g.p > H * 0.19, cs.get(k)); if (v > 0.72) mk[id(c, r)] = n; }
    return { ...out, sure: true, tie: false, weak: [], vis, marks: mk, nodes, edges, cells: vis, ext: { cells: vis, edges }, pos, rx: RX(W, H, 0.72) / W, geo: { ox: X(-dx) / W, oy: Y(-dy) / H, px: g.p / W, py: g.p / H } };
  }
  // 현재 위치: 칸 왼쪽에 서 있는 흰 사람
  function person(I, x, y, p) { let b = 0; for (const a of [0, -0.035, 0.035]) for (const c of [0, -0.04, 0.04]) b = Math.max(b, body(I, x + a * p, y + c * p, p)); return b; }
  function body(I, x, y, p) { let n = 0, w = 0; for (let i = -4; i <= 4; i++) for (let j = -8; j <= 8; j++) { n++; if (lum(I, x - 0.24 * p + i * 0.011 * p, y - 0.02 * p + j * 0.018 * p) > 205) w++; } return w / n; }
  // 아이콘: 흑백 견본과의 닮은 정도 (-1~1)
  function icon(I, x, y, R, name) { const a = []; let m = 0; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { let v = 0; for (const o of [0.25, 0.75]) for (const q of [0.25, 0.75]) v += lum(I, x + ((i + o) / 8 - 1) * R - 0.5, y + ((j + q) / 8 - 1) * R - 0.5); a.push(v); m += v; } m /= 256; let s = 0, n = 0; for (let i = 0; i < 256; i++) { const v = a[i] - m; n += v * v; s += v * marks[name][i] / 300; } return n < 256 * 900 ? 0 : s / Math.sqrt(n); }
  // 아이콘 자리는 노드 크기에 따라 다르다
  function mark(I, x, y, p, zoomed, t) { const R = I.height / 720 * (zoomed ? 23.5 : 16), q = zoomed ? 0.86 : 1, [fx, fy] = t === 'end' || t === 'boss' ? [0.35, 0.35] : t && t !== 'emp' ? [0.188, 0.162] : [0.212, 0.212]; let best = [0, '']; for (const n of ['wolf', 'acorn']) for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const v = icon(I, x + fx * q * p + dx * R / 16, y - fy * q * p + dy * R / 16, R, n); if (v > best[0]) best = [v, n]; } return best; }
  // 엔딩 표식: 정보원, 눈물의 취락, 득과 실(문명), 무의미한 부검, 5층 운명의 암시. 노드 종류마다 나올 수 있는 것만 인정한다
  const BADGE = { enc: ['informant', 'tears'], gain: ['ram'], fight: ['wolf'], fate: ['raven', 'acorn', 'informant', 'tears', 'ram', 'wolf'] };
  function badge(I, x, y, p, zoomed, t) {
    if (!BADGE[t]) return null; const R = I.height / 720 * (zoomed ? 23.5 : 16), q = zoomed ? 0.86 : 1, cx = x + 0.188 * q * p, cy = y - 0.162 * q * p; let b = [0, ''];
    for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) for (const s of [0.6, 0.68]) { const a = []; let m = 0; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = lum(I, cx + dx * R / 16 + ((i + 0.5) / 8 - 1) * R * s, cy + dy * R / 16 + ((j + 0.5) / 8 - 1) * R * s); a.push(v); m += v; } m /= 256; let n = 0; for (const v of a) n += (v - m) ** 2; if (n < 256 * 900) continue; n = Math.sqrt(n) * 1000;
      for (const g in marks.badge) { const T = marks.badge[g]; let v = 0; for (let i = 0; i < 256; i++) v += (a[i] - m) * T[i]; if (v / n > b[0]) b = [v / n, g]; } }
    return b[0] > 0.62 && BADGE[t].includes(b[1]) ? b[1] : null;
  }
  // hint: {L, k, nodes, firm} 앞서 확인한 이 층의 맵
  function read(texts, I, hint, dbg) {
    const W = I.width, H = I.height, L = floorOf(texts, W, H); if (!L) return null;
    const panel = texts.some(t => t.x > RX(W, H, 0.7) && (t.y < H * 0.12 && pick(t.s, ['이동 방식 선택'], 0.3) || t.y < H * 0.07 && t.x > RX(W, H, 0.86) && pick(t.s, ['행동력'], 0.25) || t.y > H * 0.15 && /회.{0,2}남/.test(t.s))), right = panel ? RX(W, H, 0.715) : W;
    const labels = texts.filter(t => t.y > H * 0.03 && t.y < H * 0.87 && t.x < right).map(t => ({ x: t.x, y: t.y, t: Object.keys(NODES).find(k => NODES[k] === pick(t.s, Object.values(NODES), 0.3)) })).filter(l => l.t);
    if (L === FREE || dbg === 'free') return free(labels, texts, I, L, hint, panel, right, (x, y, p) => x > W * 0.015 && x < Math.min(right, W * 0.985) - 0.1 * p && y > H * 0.085 && y < H * 0.86 && !(x < LX(W, H, 0.07) && y > H * 0.67) && !(x > RX(W, H, 0.66) && y < H * 0.3) && !(x > RX(W, H, 0.8) && y > H * 0.68));
    const g = lattice(labels, H) || register(labels, I, H, hint && hint.L === L ? hint : null, right); if (!g) return { L, panel, items: panel ? itemsOf(texts, W, H, I) : null, fail: 'lattice ' + labels.length };
    const X = c => g.ox + c * g.p, Y = r => g.oy - r * g.p, at = new Map(g.pts.map(q => [q.c + ',' + q.r, q.t]));
    const seen = (c, r) => { const x = X(c), y = Y(r); return x > W * 0.015 && x < Math.min(right, W * 0.985) - 0.1 * g.p && y > H * 0.085 && y < H * 0.86 && !(x < LX(W, H, 0.07) && y > H * 0.67) && !(x > RX(W, H, 0.66) && y < H * 0.3) && !(x > RX(W, H, 0.8) && y > H * 0.68); };
    const memo = new Map(), rg = (c, r) => { const k = c + ',' + r; if (!memo.has(k)) memo.set(k, ring(I, X(c), Y(r), H)); return memo.get(k); };
    const cand = [], first = g.pts[0];
    for (const m of g.reg ? [g.reg] : maps[L] || []) for (const c0 of g.reg ? [[first.c, first.r]] : m.a) { const sx = c0[0] - first.c, sy = c0[1] - first.r; let s = 0, off = 0, hit = 0;
      for (const q of g.pts) { const x = q.c + sx, y = q.r + sy, k = x + ',' + y; if (m.cells.has(k)) { hit++; s += 3; if (q.t === 'end') s += m.end.has(k) ? 6 : -9; else if (q.t === 'boss') s += m.boss.has(k) ? 6 : -9; else if (m.boss.has(k) || m.end.has(k) && q.t !== 'unk' && q.t !== 'haz') s -= 5; } else if (L >= 3 && L <= 5 && x > m.W) s -= 0.3; else { off++; s -= 7; } }
      if (off > 2 || !g.reg && hit < 4) continue;
      for (let x = -1; x <= m.W + 1; x++) for (let y = -1; y <= m.H + 1; y++) { const c = x - sx, r = y - sy, k = x + ',' + y; if (at.has(c + ',' + r) || !seen(c, r)) continue; const v = rg(c, r); if (m.cells.has(k)) s += v > 14 ? 1.5 : v > 7 ? 0.4 : -1.6; else if (v > 16 && (x <= m.W || L < 3)) s -= 1.2; }
      if (hint && hint.L === L && hint.k === m.k) { let d = 0; for (const q of g.pts) { const t = hint.nodes[(q.c + sx) + ',' + (q.r + sy)]; if (t && t !== 'emp') d += t === q.t ? 2 : t === 'unk' || t === 'haz' ? 0 : -2; } s += (hint.firm ? 6 : 3) + Math.max(-10, Math.min(16, d)); }
      cand.push({ m, sx, sy, s, off, hit }); }
    cand.sort((a, b) => b.s - a.s);
    // 비슷한 후보가 여럿이면 화면에 보이는 길과 얼마나 맞는지로 가린다
    { const top = cand.filter((c, i) => i < 6 && c.s > cand[0].s - 14); if (top.length > 1) { const pm = new Map(), pr = (c, r, d) => { const k = c + ',' + r + ',' + d; if (!pm.has(k)) { const q = c + (d ? 0 : 1), w = r + (d ? 1 : 0), v = seen(c, r) && seen(q, w) ? path(I, X(c), Y(r), X(q), Y(w), g.p) : -1; pm.set(k, v < 0 || path.dark <= 5 ? -1 : v); } return pm.get(k); };
      for (const t of top) { let s = 0; for (const [x, y] of t.m.a) for (const d of [0, 1]) { const q = d ? x : x + 1, w = d ? y + 1 : y; if (!t.m.cells.has(q + ',' + w)) continue; const v = pr(x - t.sx, y - t.sy, d); if (v < 0) continue; const e = t.m.roads.has(x + ',' + y + '|' + q + ',' + w); s += e ? v > 0.8 ? 0.6 : v < 0.15 ? -1.6 : 0 : v > 0.9 ? -1.2 : 0; } t.s += s; } cand.sort((a, b) => b.s - a.s); } }
    const b = cand[0], n2 = cand.find(c => b && (c.m !== b.m || c.sx !== b.sx || c.sy !== b.sy)); if (!b) return { L, panel, fail: 'layout' };
    const nodes = {}; for (const q of g.pts) { const k = (q.c + b.sx) + ',' + (q.r + b.sy); if (b.m.cells.has(k)) nodes[k] = q.t; }
    // 3~5층 오른쪽 구역: 정해진 모양 밖의 칸과 길을 화면에서 읽어 붙인다
    const xs = new Set(); if (L >= 3 && L <= 5) { for (const q of g.pts) { const x = q.c + b.sx, y = q.r + b.sy; if (x > b.m.W && y >= -1 && y <= b.m.H + 1) { xs.add(x + ',' + y); nodes[x + ',' + y] = q.t; } }
      if (xs.size) { const mx = Math.max(...[...xs].map(k => +k.split(',')[0])) + 1; for (let x = b.m.W + 1; x <= mx; x++) for (let y = -1; y <= b.m.H + 1; y++) { const k = x + ',' + y; if (!xs.has(k) && seen(x - b.sx, y - b.sy) && (rg(x - b.sx, y - b.sy) > 16 || person(I, X(x - b.sx), Y(y - b.sy), g.p) > 0.4)) { xs.add(k); nodes[k] = 'emp'; } } } for (const k of (hint && hint.k === b.m.k && hint.cells) || []) xs.add(k); }
    const extE = [], all2 = [...b.m.a, ...[...xs].map(k => k.split(',').map(Number))], allS = new Set(all2.map(c => c.join())); for (const k of xs) { const [x, y] = k.split(',').map(Number); for (const [q, r] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const n = q + ',' + r; if (!allS.has(n) || xs.has(n) && (q < x || r < y) || !seen(x - b.sx, y - b.sy) || !seen(q - b.sx, r - b.sy)) continue; extE.push([k, n, +path(I, X(x - b.sx), Y(y - b.sy), X(q - b.sx), Y(r - b.sy), g.p).toFixed(2)]); } }
    // 정해진 모양 안의 길도 화면에서 다시 확인한다. 참고 자료가 틀린 곳을 앱이 바로잡는다
    const roads = []; for (const [x, y] of b.m.a) for (const [q, r] of [[x + 1, y], [x, y + 1]]) { if (!b.m.cells.has(q + ',' + r) || !seen(x - b.sx, y - b.sy) || !seen(q - b.sx, r - b.sy)) continue; const v = path(I, X(x - b.sx), Y(y - b.sy), X(q - b.sx), Y(r - b.sy), g.p); if (path.dark > 5) roads.push([x + ',' + y, q + ',' + r, +v.toFixed(3)]); }
    const people = all2.map(([x, y]) => { const px = X(x - b.sx), py = Y(y - b.sy); return { k: x + ',' + y, v: px > 0 && px < W && py > 0 && py < H ? person(I, px, py, g.p) : 0 }; }).sort((a, c) => c.v - a.v);
    const pos = people[0].v > 0.3 && people[0].v > people[1].v * 1.4 ? people[0].k : null;
    // 걸어서 갈 수 있는 길은 게임이 밝게 켠다. 현재 위치에 붙은 길은 그 밝기로 정한다. 바로 위 길은 'YOU ARE HERE' 표시와 겹쳐서 다른 방법으로는 믿을 수 없다
    if (pos) { const [x, y] = pos.split(',').map(Number), px = X(x - b.sx), py = Y(y - b.sy), D = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([q, r]) => { const n = [x + q, y + r]; return b.m.cells.has(n.join()) && seen(n[0] - b.sx, n[1] - b.sy) ? { n: n.join(), up: r > 0, v: glow(I, px, py, q, -r, g.p, r > 0) } : null; }).filter(Boolean), on = Math.max(0, ...D.map(d => d.v)) >= 60;
      for (const d of D) { const i = roads.findIndex(q => q[0] === pos && q[1] === d.n || q[1] === pos && q[0] === d.n), others = D.some(o => o !== d && o.v >= 40); if (on && others && d.v < 6) { if (i >= 0) roads[i][2] = 0.01; else roads.push([pos, d.n, 0.01]); } else if (on && others && d.v >= 60) { if (i >= 0) roads[i][2] = 0.99; } else if (d.up && i >= 0) roads.splice(i, 1); } }
    for (const [x, y] of b.m.a) { const k = x + ',' + y; if (!nodes[k] && seen(x - b.sx, y - b.sy) && (rg(x - b.sx, y - b.sy) > 7 || k === pos)) nodes[k] = 'emp'; }
    const mk = {}, icons = [], vis = []; for (const [x, y] of b.m.a) { const c = x - b.sx, r = y - b.sy; if (!seen(c, r)) continue; const [v, n] = mark(I, X(c), Y(r), g.p, g.p > H * 0.19, nodes[x + ',' + y]); vis.push(x + ',' + y); if (v > 0.55) icons.push(x + ',' + y + n + v.toFixed(2)); if (v > 0.72) mk[x + ',' + y] = n; }
    const badges = {}; for (const [x, y] of all2) { const k = x + ',' + y, c = x - b.sx, r = y - b.sy; if (BADGE[nodes[k]] && seen(c, r)) { const v = badge(I, X(c), Y(r), g.p, g.p > H * 0.19, nodes[k]); if (v) badges[k] = v; } }
    const alts = [...new Set(cand.filter(c => c.s > b.s - 6).map(c => c.m.k))];
    const tie = cand.some(c => c !== b && c.m === b.m && c.s > b.s - 4), weak = b.m.a.map(c => c.join()).filter(k => nodes[k] === 'emp' && k !== pos && !mk[k] && (([x, y]) => rg(x - b.sx, y - b.sy) < 14)(k.split(',').map(Number)));
    const out = { L, k: b.m.k, tie, weak, sure: !g.reg && (!n2 || b.s - n2.s >= 5), few: !!g.reg, byk: Object.fromEntries([...cand].reverse().map(c => [c.m.k, +(c.s - b.s).toFixed(1)])), alts, roads, badges, marks: mk, vis, cells: all2.map(c => c.join()), ext: xs.size ? { cells: [...xs], edges: extE } : null, margin: n2 ? +(b.s - n2.s).toFixed(1) : 99, score: +b.s.toFixed(1), off: b.off, nodes, pos, panel, rx: RX(W, H, 0.72) / W, geo: { ox: X(-b.sx) / W, oy: Y(-b.sy) / H, px: g.p / W, py: g.p / H }, items: panel ? itemsOf(texts, W, H, I) : null };
    if (dbg) { out.icons = icons; out.people = people.slice(0, 3).map(q => q.k + ':' + q.v.toFixed(2)); out.second = n2 && n2.m.k; out.rings = b.m.a.filter(([x, y]) => !at.has((x - b.sx) + ',' + (y - b.sy)) && seen(x - b.sx, y - b.sy)).map(([x, y]) => Math.round(rg(x - b.sx, y - b.sy))); out.empties = []; for (let x = 0; x <= b.m.W; x++) for (let y = 0; y <= b.m.H; y++) if (!b.m.cells.has(x + ',' + y) && seen(x - b.sx, y - b.sy) && !at.has((x - b.sx) + ',' + (y - b.sy))) out.empties.push(Math.round(rg(x - b.sx, y - b.sy))); }
    return out;
  }
  // 이동 방식 선택 창: 'N회 남음'과 그 아래 가공품 이름을 짝짓는다
  // seen: 이름이 보인 종류, cut: 남은 횟수가 화면 밖으로 잘린 종류
  // 'N회 남음'의 숫자. 글자 인식은 한 글자짜리 숫자를 자주 틀려서 모양으로 견준다
  function useNum(I, x, y) {
    const k = I.height / 720, x0 = Math.round(x - 38 * k), x1 = Math.round(x - 17 * k), y0 = Math.round(y - 9 * k), y1 = Math.round(y + 9 * k), w = x1 - x0, h = y1 - y0; if (x0 < 0 || y0 < 0 || y1 >= I.height || x1 >= I.width) return null;
    const v = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((y0 + j) * I.width + x0 + i) * 4; v[j * w + i] = I.data[o] * 0.299 + I.data[o + 1] * 0.587 + I.data[o + 2] * 0.114; }
    const so = [...v].sort((a, b) => a - b), lo = so[so.length * 0.2 | 0], hi = so[so.length - 1]; if (hi - lo < 50) return null; const th = lo + (hi - lo) * 0.55, runs = []; let s = -1;
    for (let i = 0; i <= w; i++) { let on = false; if (i < w) for (let j = 0; j < h; j++) if (v[j * w + i] > th) { on = true; break; } if (on && s < 0) s = i; if (!on && s >= 0) { if (i - s >= 3 * k) runs.push([s, i]); s = -1; } }
    if (!runs.length) return null; const at = 38 * k - 27.5 * k, [a, b] = runs.sort((p, q) => Math.abs((p[0] + p[1]) / 2 - at) - Math.abs((q[0] + q[1]) / 2 - at))[0]; let t = h, u = 0; for (let j = 0; j < h; j++) for (let i = a; i < b; i++) if (v[j * w + i] > th) { if (j < t) t = j; if (j > u) u = j; }
    const gh = u - t + 1, gw = b - a, sw = Math.max(gw, Math.floor(gh * 0.75)), off = Math.floor((sw - gw) / 2); if (gh < 8 * k) return null; let mn = 1e9; for (let j = t; j <= u; j++) for (let i = a; i < b; i++) mn = Math.min(mn, v[j * w + i]);
    const g = []; for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) { let q = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) { const i = Math.floor((c + (n + 0.5) / 4) / 9 * sw) - off, j = Math.floor((r + (m + 0.5) / 4) / 12 * gh); q += i >= 0 && i < gw ? v[(t + j) * w + a + i] - mn : 0; } g.push(q); }
    const m = g.reduce((p, q) => p + q, 0) / 108, n = Math.hypot(...g.map(q => q - m)); let top = null, bs = 0.78; for (const d in marks.use) { const c = g.reduce((p, q, i) => p + (q - m) * marks.use[d][i], 0) / n; if (c > bs) { bs = c; top = +d; } } return top;
  }
  // 설명으로 가공품을 가린다. '엄마의 녹은 눈'에도 '비작전'이 있어 팔계는 '랜덤 비작전'이 다 보여야 하고, 둘 이상이 될 수 있는 설명(8칸, 12칸)은 정하지 않는다
  const byText = (texts, W, H, c) => {
    const s = texts.filter(t => t.x > RX(W, H, 0.7) && t.x < RX(W, H, 0.92) && t.y - c.y > H * 0.03 && t.y - c.y < H * 0.115).sort((a, b) => a.y - b.y).map(t => t.s.replace(/\s/g, '')).join('');
    if (/[가-힣]덤비작전/.test(s)) return 'pig'; if (/비작전/.test(s)) return null; if (/직선2칸/.test(s)) return 'wheel'; if (/직선3칸/.test(s)) return 'exo'; if (!/[0-9]칸/.test(s) && /임의노드/.test(s) && /소모하지/.test(s)) return 'pack'; return null;
  };
  function itemsOf(texts, W, H, I) {
    const left = texts.filter(t => t.x > RX(W, H, 0.73) && /회.{0,2}남/.test(t.s)).map(t => ({ y: t.y, n: I && useNum(I, t.x, t.y) || +(t.s.match(/([1-5])\s*회/) || [])[1] || 0 })).filter(c => c.n), names = texts.filter(t => t.x > RX(W, H, 0.88)).map(t => ({ y: t.y, n: pick(t.s, [...Object.values(ITEMS), '도보 이동'], 0.36) })).filter(t => t.n), got = {}; let last = 0, pairs = 0;
    for (const c of left) { const m = names.find(q => q.y - c.y > H * 0.08 && q.y - c.y < H * 0.14); if (!m) { const id = byText(texts, W, H, c); if (id) { got[id] = (got[id] || 0) + c.n; c.id = id; } } /* 이름이 화면 아래로 잘려도 설명으로 안다 */ if (!m || m.n === '도보 이동') continue; pairs++; const id = Object.keys(ITEMS).find(k => ITEMS[k] === m.n); got[id] = (got[id] || 0) + c.n; }
    const on = texts.find(t => t.x > RX(W, H, 0.86) && /^장[착작].?중$|^[가-힣]착중$/.test(t.s.replace(/\s/g, ''))), eqn = on && names.filter(q => q.y - on.y > H * 0.01 && q.y - on.y < H * 0.07).sort((a, b) => a.y - b.y)[0], eq = !eqn ? null : eqn.n === '도보 이동' ? 'foot' : Object.keys(ITEMS).find(k => ITEMS[k] === eqn.n);
    for (const q of names) last = Math.max(last, q.y); const all = names.filter(q => q.n !== '도보 이동').map(q => Object.keys(ITEMS).find(k => ITEMS[k] === q.n)), full = {}; for (const i of all) full[i] = (full[i] || 0) + 1; for (const c of left) { const m = names.find(q => q.y - c.y > H * 0.08 && q.y - c.y < H * 0.14); if (m && m.n !== '도보 이동') full[Object.keys(ITEMS).find(k => ITEMS[k] === m.n)]--; } const rows = names.map(q => { const c = left.find(c => q.y - c.y > H * 0.08 && q.y - c.y < H * 0.14); return { id: q.n === '도보 이동' ? 'foot' : Object.keys(ITEMS).find(k => ITEMS[k] === q.n), n: c ? c.n : null, x: 0, y: q.y / H }; }).concat(left.filter(c => c.id).map(c => ({ id: c.id, n: c.n, x: 0, y: c.y / H + 0.12 }))).sort((a, b) => a.y - b.y); return { rows, eq, cut: Object.keys(full).filter(k => full[k] > 0), low: left.some(c => c.y > H * 0.74 && !names.some(q => q.y - c.y > H * 0.08 && q.y - c.y < H * 0.14)), n: names.length, clean: pairs === left.length && pairs === names.filter(q => q.n !== '도보 이동').length, got, top: names.some(q => q.n === '도보 이동'), bottom: last > 0 && last < H * 0.875 };
  }
  // 행동력 숫자: 게임 글꼴 견본과 견준다. 알림에 가려 흐리거나 닮은 숫자가 없으면 null
  const apAt = (texts, I) => { const W = I.width, H = I.height, t = texts.find(t => t.x > RX(W, H, 0.84) && t.y < H * 0.18 && pick(t.s, ['행동력'], 0.25)); return t ? { x: t.x, y: t.y, p: t.y < H * 0.075 } : null; };
  // 행동력: '행동력' 글자 아래의 큰 숫자. 메뉴 배율과 밝기 기준을 바꿔 가며 읽고 가장 잘 맞는 것을 쓴다
  function ap(texts, I, at, scale) {
    const W = I.width, H = I.height, base = H / 720, t = at || texts.find(t => t.x > RX(W, H, 0.84) && t.y < H * 0.18 && pick(t.s, ['행동력'], 0.25)); if (!t) return null;
    const inPanel = at ? at.p : t.y < H * 0.075, us = []; for (const q of [scale, inPanel ? 0 : (W - t.x) / 114, base * 10 / 9, base]) if (q > base * 0.88 && q < base * 1.4 && !us.some(c => Math.abs(c / q - 1) < 0.012)) us.push(q);
    let best = null; for (const u of us) for (const th of [170, 205, 130]) { const r = digitsAt(I, t, u, inPanel, th); if (r && (!best || r.v > best.v + (r.n < best.n ? 0.12 : 0))) best = r; if (best && best.v > 0.95) return best.s; } return best && best.v > 0.8 ? best.s : null;
  }
  function digitsAt(I, t, u, inPanel, th) {
    const x0 = Math.round(t.x + ((inPanel ? 2 : -10) - 26) * u), y0 = Math.round(t.y + ((inPanel ? 32 : 38.5) - 22) * u), w = Math.round((inPanel ? 58 : 60) * u), h = Math.round(44 * u), on = new Uint8Array(w * h), id = new Int16Array(w * h), box = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[y * w + x] = lum(I, x0 + x, y0 + y) > th ? 1 : 0;
    for (let i = 0; i < w * h; i++) if (on[i] && !id[i]) { const n = box.length + 1, b = { n, x: w, y: h, r: 0, b: 0, c: 0 }, st = [i]; id[i] = n; while (st.length) { const q = st.pop(), a = q % w, e = q / w | 0; b.c++; b.x = Math.min(b.x, a); b.r = Math.max(b.r, a); b.y = Math.min(b.y, e); b.b = Math.max(b.b, e); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = a + dx, Y = e + dy, k = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && on[k] && !id[k]) { id[k] = n; st.push(k); } } } box.push(b); }
    // 글자 높이는 배율 1에서 약 33, 화면 가장자리에 잘린 조각은 뺀다
    const ds = box.filter(b => { const bh = b.b - b.y + 1; return bh > 25 * u && bh < 39 * u && b.r - b.x < 28 * u && b.y > 0 && b.b < h - 1 && b.x > 0 && b.r < w - 1; }).sort((a, b) => a.x - b.x); if (box.some(b => b.r >= w - 1 && b.x < 48 * u && b.b - b.y + 1 > 25 * u)) return null; // 숫자가 잘렸으면 나머지만 읽지 않는다
    if (!ds.length || ds.length > 2) return null; let s = '', low = 1;
    for (const b of ds) { const bw = b.r - b.x + 1, bh = b.b - b.y + 1; const v = []; for (let j = 0; j < 16; j++) for (let i = 0; i < 12; i++) { let c = 0; for (let q = 0; q < 16; q++) { const X = b.x + ((i + (q % 4 + 0.5) / 4) / 12 * bw | 0), Y = b.y + ((j + ((q >> 2) + 0.5) / 4) / 16 * bh | 0); if (id[Y * w + X] === b.n) c++; } v.push(c); }
      let top = '', bs = 0; for (const d in marks.digit) { if ((d === '1') !== bw / bh < 0.45) continue; const c = corr(v, marks.digit[d]); if (c > bs) { bs = c; top = d; } } low = Math.min(low, bs); s += top; }
    return +s <= 20 ? { s: +s, v: low, n: ds.length } : null;
  }
  function corr(a, b) { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let s = 0, p = 0, q = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; s += x * y; p += x * x; q += y * y; } return s / Math.sqrt(p * q || 1); }
  // 화면이 그대로일 때 글자 인식 없이 현재 위치만 다시 본다
  function where(I, m) { const W = I.width, H = I.height, p = m.geo.py * H, A = m.cells ? m.cells.map(c => c.split(',').map(Number)) : ((maps[m.L] || []).find(q => q.k === m.k) || {}).a; if (!A) return null; const a = A.map(([x, y]) => { const X = (m.geo.ox + x * m.geo.px) * W, Y = (m.geo.oy - y * m.geo.py) * H; return { k: x + ',' + y, v: X > 0 && X < (m.panel ? RX(W, H, 0.715) : W) && Y > 0 && Y < H * 0.9 ? person(I, X, Y, p) : 0 }; }).sort((a, b) => b.v - a.v); return a[0].v > 0.3 && a[0].v > a[1].v * 1.4 ? a[0].k : null; }
  // 지금 고른 이동 방식: 행동력 오른쪽 그림이 흰 발이면 도보(foot), 둘레가 푸른 보라로 빛나면 가공품(item). 알림에 가리면 null
  function gear(I, t, scale) {
    if (!t || t.p) return null; const W = I.width, H = I.height, base = H / 720, us = [scale, (W - t.x) / 114].filter(q => q > base * 0.88 && q < base * 1.4), D = I.data, at = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4; return [D[i], D[i + 1], D[i + 2]]; };
    for (const u of us) { const cx = t.x + 48.6 * u, cy = t.y + 39 * u; let v = 0, l = 0, n = 0, w = 0, m = 0;
      for (let r = 28; r <= 34; r += 2) for (let g = -165; g < -14; g += 5) { const c = at(cx + r * u * Math.cos(g * Math.PI / 180), cy + r * u * Math.sin(g * Math.PI / 180)); if (c) { v += c[2] - c[1]; l += (c[0] + c[1] + c[2]) / 3; n++; } }
      for (let i = -22; i < 23; i += 2) for (let j = -22; j < 23; j += 2) if (i * i + j * j < 480 && !(i > 8 && j > 8)) { const c = at(cx + i * u, cy + j * u); if (c) { m++; if (Math.min(...c) > 150 && Math.max(...c) - Math.min(...c) < 40) w++; } }
      if (!n || !m) continue; v /= n; l /= n; w /= m; if (l < 55) continue; if (w > 0.25 && v < 15) return 'foot'; if (w < 0.15 && v > 25) return 'item'; }
    return null;
  }
  // 노드 이름 한 글자의 폭(화면 높이에 대한 비율). 순서 번호를 이름 바로 앞에 붙일 때 쓴다
  function glyph(texts, W, H) { const v = []; for (const t of texts) { if (!t.w || t.y < H * 0.06 || t.y > H * 0.87 || t.x > RX(W, H, 0.7)) continue; const n = pick(t.s, Object.values(NODES), 0.2); if (!n || n === NODES.end || n === NODES.boss || n === NODES.trail || n.replace(/ /g, '').length < 4) continue; v.push((t.w - t.h * 0.42) / (n.replace(/ /g, '').length + 0.3 * (n.split(' ').length - 1)) / H); } return v.length ? v.sort((a, b) => a - b)[v.length >> 1] : 0; }
  return { person, init, read, ap, apAt, where, glyph, gear };
})();
if (typeof module !== 'undefined') module.exports = MAPREAD;

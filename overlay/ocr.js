// 화면 글자 찾기(검출) + 한국어 읽기(인식) + 소장품 이름 맞추기
const OCR = (() => {
  let det, rec, chars, items, crew = []; const line = [];
  const canvas = (w, h) => new OffscreenCanvas(w, h);
  async function load(base, threads) {
    ort.env.wasm.wasmPaths = base + 'ort/'; ort.env.wasm.numThreads = threads;
    const get = async f => new Uint8Array(await (await fetch(base + f)).arrayBuffer()), o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    det = await ort.InferenceSession.create(await get('models/det.onnx'), o);
    rec = await ort.InferenceSession.create(await get('models/korean_rec.onnx'), o);
    chars = [...await (await fetch(base + 'models/chars.json')).json()];
  }
  // team이 2 이상이면 일꾼을 여러 개 두고 나눠 읽는다. 휴대폰 웹뷰에서는 스레드를 쓸 수 없어 이 방법으로 여러 코어를 쓴다
  async function init(base, list, threads, team = 1) {
    items = list.map(i => ({ ...i, j: jamo(clean(i.n)), len: clean(i.n).length }));
    if (team < 2) return load(base, threads);
    const hire = () => new Promise((ok, no) => { const w = new Worker('ocr.js'), m = { w, jobs: new Map(), n: 0 }, die = e => { crew = crew.filter(q => q !== m); for (const j of m.jobs.values()) j.tries++ ? j.no(new Error(e)) : line.unshift(j); m.jobs.clear(); w.terminate(); no(new Error(e)); deal(); };
      w.onerror = e => die('worker ' + e.message); w.onmessage = ({ data: { i, r, e } }) => { if (i === 0) { if (e !== undefined) return die(e); crew.push(m); ok(); return deal(); } const j = m.jobs.get(i); m.jobs.delete(i); e === undefined ? j.ok(r) : j.no(new Error(e)); deal(); }; w.postMessage({ i: 0, k: 'load', a: [base, 1] }); });
    try { await hire(); } catch { return load(base, 1); } // 첫 일꾼이 준비되면 바로 읽기 시작하고, 나머지는 뒤에서 하나씩 더한다
    (async () => { for (let i = 1; i < team; i++) try { await hire(); } catch { break; } })();
  }
  const deal = () => { while (line.length) { const m = crew.reduce((p, q) => q.jobs.size < 2 && (!p || q.jobs.size < p.jobs.size) ? q : p, null); if (!m) { if (!crew.length && !det) for (const j of line.splice(0)) j.no(new Error('no worker')); return; } const j = line.shift(); m.jobs.set(++m.n, j); m.w.postMessage({ i: m.n, k: j.k, a: j.a }); } };
  const work = (k, ...a) => crew.length ? new Promise((ok, no) => { line.push({ k, a, ok, no, tries: 0 }); deal(); }) : k === 'find' ? find(...a) : spell(...a);
  const find = async (f, w, h) => Object.values(await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, h, w]) }))[0].data;
  async function spell(f, w, h) {
    const y = (await rec.run({ x: new ort.Tensor('float32', f, [1, 1, h, w]) })).y, [, T, K] = y.dims, a = y.data; let last = 0, s = '';
    for (let t = 0; t < T; t++) { let m = 0, v = -1; for (let i = 0; i < K; i++) if (a[t * K + i] > v) { v = a[t * K + i]; m = i; } if (m && m !== last) s += chars[m - 1] || ''; last = m; }
    return s;
  }
  // 화면을 세로로 나눠 함께 찾은 뒤 이어 붙인다. 경계의 글자가 잘리지 않게 양쪽을 겹친다
  async function detect(f, w, h) {
    const N = Math.min(3, crew.length); if (N < 2) return work('find', f, w, h); const out = new Float32Array(w * h), lap = 128, cut = Array.from({ length: N + 1 }, (_, i) => Math.round(w * i / N / 32) * 32);
    await Promise.all(cut.slice(1).map(async (b, i) => { const a = cut[i], x0 = Math.max(0, a - lap), x1 = Math.min(w, b + lap), pw = x1 - x0, g = new Float32Array(3 * pw * h); for (let k = 0; k < 3; k++) for (let y = 0; y < h; y++) { const o = (k * h + y) * w; g.set(f.subarray(o + x0, o + x1), (k * h + y) * pw); }
      const p = await work('find', g, pw, h); for (let y = 0; y < h; y++) out.set(p.subarray(y * pw + a - x0, y * pw + b - x0), y * w + a); })); return out;
  }
  const clean = s => s.replace(/[^가-힣0-9A-Za-zαβγ]/g, '');
  // 글자를 초성·중성·종성으로 나눠 비슷한 글자를 헷갈린 경우를 적게 센다
  const jamo = s => [...s].flatMap(c => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? ['a' + (n / 588 | 0), 'b' + ((n % 588) / 28 | 0), 'c' + n % 28] : [c.toLowerCase()]; });
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; let m = i; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < m) m = q[j]; } if (m > max) return max + 1; p = q; }
    return p[b.length];
  }
  function match(text) {
    const t = clean(text), j = jamo(t); if (t.length < 2) return null;
    let best = null, second = 99;
    for (const it of items) { const max = it.len <= 2 ? 1 : it.len === 3 ? 2 : Math.floor(it.j.length * 0.27), d = dist(j, it.j, max); if (d > max) continue; if (!best || d < best.d) { if (best) second = best.d; best = { it, d }; } else second = Math.min(second, d); }
    return best && (best.d === 0 || best.d < second) ? best : null;
  }
  async function boxes(src, W, H) {
    const s = Math.min(1, 1280 / Math.min(W, H * 16 / 9)), w = Math.max(32, Math.round(W * s / 32) * 32), h = Math.max(32, Math.round(H * s / 32) * 32);
    const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, n = w * h, f = new Float32Array(3 * n), M = [0.485, 0.456, 0.406], S = [0.229, 0.224, 0.225];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[k * n + i] = (d[i * 4 + 2 - k] / 255 - M[k]) / S[k];
    const p = await detect(f, w, h);
    const seen = new Uint8Array(n), out = [], st = [];
    for (let i = 0; i < n; i++) {
      if (seen[i] || p[i] < 0.3) continue;
      let x0 = w, x1 = 0, y0 = h, y1 = 0, sum = 0, cnt = 0; st.push(i); seen[i] = 1;
      while (st.length) { const q = st.pop(), a = q % w, b = q / w | 0; sum += p[q]; cnt++; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b;
        for (const r of [a > 0 ? q - 1 : -1, a < w - 1 ? q + 1 : -1, b > 0 ? q - w : -1, b < h - 1 ? q + w : -1]) if (r >= 0 && !seen[r] && p[r] >= 0.3) { seen[r] = 1; st.push(r); } }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (cnt < 12 || sum / cnt < 0.5 || bh < 4) continue;
      const g = bw * bh * 1.6 / (2 * (bw + bh)), sx = W / w, sy = H / h;
      out.push({ x: Math.max(0, (x0 - g) * sx), y: Math.max(0, (y0 - g) * sy), r: Math.min(W, (x1 + 1 + g) * sx), b: Math.min(H, (y1 + 1 + g) * sy) });
    }
    return out.map(o => ({ x: o.x, y: o.y, w: o.r - o.x, h: o.b - o.y }));
  }
  // 앞서 읽은 자리의 그림이 그대로면 그 글자를 다시 쓴다
  let memo = []; const mc = canvas(48, 12), mx = mc.getContext('2d', { willReadFrequently: true });
  async function again(src, b, next, at) {
    mx.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, 48, 12); const d = mx.getImageData(0, 0, 48, 12).data, g = new Uint8Array(576); for (let i = 0; i < 576; i++) g[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
    const t = b.h * 0.12 + 1, o = memo.find(m => Math.abs(m.x - b.x) < t && Math.abs(m.y - b.y) < t && Math.abs(m.w - b.w) < t * 1.5 && Math.abs(m.h - b.h) < t); let s = null;
    if (o && o.n < 12) { let a = 0, mxd = 0; for (let i = 0; i < 576; i++) { const e = Math.abs(o.g[i] - g[i]); a += e; if (e > mxd) mxd = e; } if (a / 576 < 3 && mxd < 26) s = o.s; }
    if (s === null) next[at] = { x: b.x, y: b.y, w: b.w, h: b.h, g, s: s = await read(src, b), n: 0 }; else next[at] = { ...o, n: o.n + 1 }; return s;
  }
  async function read(src, b) {
    const h = 64, w = Math.min(900, Math.max(32, Math.ceil(b.w / b.h * h))), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, f = new Float32Array(w * h); let lo = 255, hi = 0;
    for (let i = 0; i < f.length; i++) { const v = f[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; if (v < lo) lo = v; if (v > hi) hi = v; }
    const k = hi - lo > 30 ? 255 / (hi - lo) : 1; for (let i = 0; i < f.length; i++) f[i] = ((f[i] - lo) * k / 255 - 0.5) / 0.5;
    return work('spell', f, w, h);
  }
  // 정해진 이름들 가운데 가장 가까운 것 (r: 허용 비율)
  const cache = new Map();
  function nearest(text, names, r) { const j = jamo(clean(text)); if (j.length < 4) return null; let b = null, bd = 99; for (const n of names) { let q = cache.get(n); if (!q) cache.set(n, q = jamo(clean(n))); const max = Math.floor(q.length * r), d = dist(j, q, max); if (d <= max && d < bd) { bd = d; b = n; } } return b; }
  // 이름이 두 줄로 나뉜 것은 이어 붙여 한 번만 맞춘다 (둘째 줄이 다른 소장품 이름과 같을 수 있다)
  function join(L) {
    for (const p of L) { if (p.m && p.m.d === 0) continue; const h = p.b.h, q = L.find(q => q !== p && Math.abs(q.b.x - p.b.x) < h * 0.9 && q.b.y - (p.b.y + h) > -h * 0.5 && q.b.y - (p.b.y + h) < h * 0.9 && q.b.h / h > 0.7 && q.b.h / h < 1.45); if (!q) continue;
      const m = match(p.s + q.s); if (!m || p.m && p.m.it !== m.it && p.m.d <= m.d || m.it.len < clean(p.s).length + clean(q.s).length * 0.5) continue; p.m = null; q.m = m; }
  }
  async function scan(src, W, H, own = []) {
    const bs = (await boxes(src, W, H)).filter(b => b.h > H * 0.016 && b.h < H * 0.075 && b.w > b.h * 1.2 && b.w < Math.min(W, H * 16 / 9) * 0.3 && !own.some(r => (b.x + b.w / 2) / W > r[0] && (b.x + b.w / 2) / W < r[2] && (b.y + b.h / 2) / H > r[1] && (b.y + b.h / 2) / H < r[3])).slice(0, 80), hits = [], texts = [], L = [];
    const rest = () => new Promise(f => setTimeout(f)); await rest(); let n = 0; const next = []; // 읽는 도중에도 화면 표시와 위치 확인이 멈추지 않게 한다
    const got = []; if (crew.length) { const order = bs.map((b, i) => i).sort((p, q) => bs[q].w / bs[q].h - bs[p].w / bs[p].h); await Promise.all(order.map(async i => { got[i] = await again(src, bs[i], next, i); })); } else for (const b of bs) { if (++n % 3 === 0) await rest(); got[n - 1] = await again(src, b, next, n - 1); }
    for (const [i, b] of bs.entries()) { const s = got[i], m = match(s); texts.push({ s, x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h }); L.push({ b, s, m }); } memo = next; join(L);
    for (const { b, m } of L) if (m) hits.push({ x: b.x / W, y: b.y / H, w: b.w / W, h: b.h / H, n: m.it.n, t: m.it.t, g: m.it.g, k: m.it.k, d: m.it.d });
    return { hits, texts };
  }
  return { init, load, find, spell, scan, match, nearest, read };
})();
// 글자 인식은 오래 걸리므로 따로 돌린다. 그동안에도 표시가 끊기지 않고, 맵이 움직이면 바로 알아챈다
if (typeof document === 'undefined' && typeof importScripts === 'function') {
  importScripts('ort/ort.wasm.min.js'); onmessage = async ({ data: { i, k, a } }) => { try { const r = await OCR[k](...a); a[0] instanceof ImageBitmap && a[0].close(); postMessage({ i, r }); } catch (e) { postMessage({ i, e: String(e && e.message || e) }); } };
} else if (typeof document !== 'undefined') {
  const w = new Worker('ocr.js'), P = new Map(); let n = 0; w.onmessage = ({ data: { i, r, e } }) => { const [f, g] = P.get(i); P.delete(i); e === undefined ? f(r) : g(new Error(e)); }; w.onerror = e => { for (const [, g] of P.values()) g(new Error('ocr worker ' + e.message)); P.clear(); };
  const ask = (k, a, t = []) => new Promise((f, g) => { P.set(++n, [f, g]); w.postMessage({ i: n, k, a }, t); });
  OCR.init = (...a) => ask('init', a); OCR.scan = async (c, W, H, own) => { const b = await createImageBitmap(c); return ask('scan', [b, W, H, own], [b]); };
  OCR.read = (c, b) => { const x = Math.floor(b.x), y = Math.floor(b.y), t = new OffscreenCanvas(Math.ceil(b.x + b.w) - x + 1, Math.ceil(b.y + b.h) - y + 1); t.getContext('2d').drawImage(c, -x, -y); const m = t.transferToImageBitmap(); return ask('read', [m, { x: b.x - x, y: b.y - y, w: b.w, h: b.h }], [m]); };
}

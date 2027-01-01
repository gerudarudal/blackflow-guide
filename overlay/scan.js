// Reuse the full-frame OCR. Only retry a missing title in a recognized collection grid.
let relicNames=[],retryKey='',retryValue=null;
async function inspectBag(res,c,w,h){
 const words=res.texts.map(t=>t.s).join('').replace(/\s/g,'');
 const combat=/작전개시|빠른편성|적정보|배치가능인원수?[:：]|작전진행중/.test(words);
 const data={combat,finish:/작전종료|작전성공|작전실패|작전완료/.test(words)};
 // Require both the exact concept name and the activation wording on a single line.
 for(const t of res.texts){
  const line=t.s.replace(/\s/g,'');
  const hit=line.match(/(도색된리베리|도색된페로|도색된에기르|새모형|개모형|물고기모형)(?:효과)?(?:발동|활성화)(?:!|$)/);
  if(hit)(data.active??=[]).push(hit[1]);
 }
 if(!/숨기기/.test(words))return data;
 const hits=res.hits.filter(a=>a.k==='소장품'&&a.y<.89).sort((a,b)=>a.y-b.y);
 if(!hits.length)return data;
 const rows=[];
 for(const a of hits){
  let y=a.y+a.h/2,r=rows.find(t=>Math.abs(t.y-y)<.033);
  if(!r){r={y,l:[null,null,null]};rows.push(r)}
  const col=Math.round((a.x-.135)/.316);
  if(col>=0&&col<3)r.l[col]=a.n;
 }
 const missing=rows.slice(0,-1).find(r=>r.l.filter(Boolean).length===2);
 if(missing){
  const col=missing.l.indexOf(null),key=JSON.stringify(rows.map(r=>r.l));
  if(key!==retryKey){
   retryKey=key;retryValue=null;
   try{const raw=await OCR.read(c,{x:w*(.128+.316*col),y:Math.max(0,h*(missing.y-.019)),w:w*.182,h:h*.038});
   if(typeof raw==='string')retryValue=OCR.nearest(raw,relicNames,.12)}catch{}
  }
  if(retryValue)missing.l[col]=retryValue
 }
 data.grid=rows.flatMap(r=>r.l).filter(Boolean);
 const count=res.texts.find(t=>t.x/w>.76&&t.x/w<.835&&t.y/h>.91&&/^\d{1,3}$/.test(t.s.trim()));
 if(count)data.total=+count.s;
 return data
}


const v = document.getElementById('v'), out = document.getElementById('o'), COLOR = { G: '#ff4b4b', S: '#ffa91f', A: '#ffe14d', B: '#4cc6ff', C: '#c3ccd3', D: '#959ca3', E: '#959ca3', F: '#959ca3' };
// 아래 바의 소장품 칸만 비교한다 (64x36으로 줄인 화면에서)
const low = (a, b) => { let s = 0; for (let y = 33; y < 36; y++) for (let x = 6; x < 26; x++) for (let c = 0; c < 3; c++) s += Math.abs(a[(y * 64 + x) * 4 + c] - b[(y * 64 + x) * 4 + c]); return s / 180; };
let goal = null, barBad = 0, barNote = '', barRef = null, ask = true, info = {}, events = [], evt = null, votes = {}, views = new Set(), quickPos = null, quickN = 0, lastGain = null, gainAt = {}, shopSeen = {}, senseKey = '', nulls = 0;
let barSig = '', map = null, route = null, hint = null, ref = null;
let cur = null, on = false, ready = false, stream, prev, still = 0, done = false, busy = false, floor = 1, last = [], idle = 0, black = 0, sent = '';
const say = (k, x) => window.scan.send(k, x);
const small = new OffscreenCanvas(64, 36), sx = small.getContext('2d', { willReadFrequently: true });
// 새 화면이 왔을 때만 한 번 줄여 두고, 움직임 확인은 모두 이것으로 한다
let thumb = null, thumbAt = -1; const peek = r => { const n = v.getVideoPlaybackQuality().totalVideoFrames; if (n !== thumbAt || !thumb) { sx.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, 64, 36); thumb = sx.getImageData(0, 0, 64, 36).data; thumbAt = n; } return thumb; };
// 마지막으로 읽은 화면과 거의 같으면 다시 읽는 간격을 늘린다
let readD = null, readKey = '', recheck = false; const same = d => { if (!readD) return false; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - readD[i]) + Math.abs(d[i + 1] - readD[i + 1]) + Math.abs(d[i + 2] - readD[i + 2]) > 36) return false; return true; };
const tier = t => t.includes('|') ? t.split('|')[floor > 3 ? 1 : 0] : t;
function draw() {
  const W = innerWidth, H = innerHeight;
  out.replaceChildren(...last.map(h => { const t = goal && goal.buy === h.n ? `★ 엔딩 ${goal.n} ${goal.name}` : tier(h.t), e = document.createElement('div'), s = Math.max(14, h.h * H * 0.62); e.className = 'b' + (t ? h.g ? ' g' : '' : ' none'); e.style.setProperty('--c', COLOR[t[0]] || '#c3ccd3'); const f = document.createElement('span'); f.textContent = t || '등급 없음'; f.style.background = COLOR[t[0]] || ''; e.append(f); e.style.fontSize = (t ? s * 1.18 : s * 0.62) + 'px'; e.style.height = s * 1.35 + 'px'; e.style.top = (h.y + h.h / 2) * H - s * 0.675 + 'px'; const w = t ? s * (0.8 + 0.62 * t.length) : s * 3.1; e.style.left = Math.min(W - w - 2, (h.x + h.w) * W + 3) + 'px'; return e; }));
  const list = last.map(h => ({ n: h.n, t: tier(h.t), g: h.g, k: h.k, d: h.d })), key = JSON.stringify(list); if (key !== sent) { sent = key; say('found', list); }
}
const diffOf = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (64 * 36 * 3); };
const el = (t, x) => { const e = document.createElement(t); if (x) e.textContent = x; return e; }, $id = i => document.getElementById(i);
// 물음표와 설명이 있는 자리를 본체에 알린다. 본체가 마우스 위치를 직접 보고 그 자리에서만 클릭을 받게 한다
let areaKey = '', pinned = false, hoverT = 0; const areas = () => { const l = document.body.classList.contains('veil') ? [] : [...document.querySelectorAll('#q i'), ...($id('card').hidden ? [] : [$id('card')])].map(e => { const r = e.getBoundingClientRect(), m = e.id === 'card' ? 0 : 5; return [Math.round(r.x - m), Math.round(r.y - m), Math.round(r.width + 2 * m), Math.round(r.height + 2 * m)]; }), k = JSON.stringify(l); if (k !== areaKey) { areaKey = k; say('areas', l); } };
const setHot = () => areas(), shut = () => { $id('card').hidden = true; pinned = false; areas(); };
window.scan.on('over', i => { clearTimeout(hoverT); const q = document.querySelectorAll('#q i'); q.forEach((e, j) => e.classList.toggle('on', j === i)); if (i >= 0 && i < q.length) hoverT = setTimeout(() => { const e = document.querySelectorAll('#q i')[i]; if (e && !(pinned && !$id('card').hidden)) e.onhover(); }, 280); else if (i < 0) hoverT = setTimeout(() => { if (!pinned) shut(); }, 400); });
// 노드 옆 물음표와 설명
function marks() {
  const q = $id('q'); if (!map || !ask) { q.replaceChildren(); shut(); setHot(false); return; } const W = innerWidth, H = innerHeight, g = map.geo, p = g.py * H, right = map.panel ? W * (map.rx || 0.72) : W; q.style.fontSize = Math.max(9, p * 0.095) + 'px';
  q.replaceChildren(...Object.entries(map.nodes).filter(([k, t]) => t !== 'emp' || map.marks[k]).map(([k, t]) => { const [x, y] = k.split(',').map(Number), big = t === 'end' || t === 'boss', X = (g.ox + x * g.px) * W + p * ((big ? 0.34 : 0.25) + (route && route.L === map.L && route.k === map.k && route.from === map.pos && route.steps[0]?.to === k ? 0.09 : 0)), Y = (g.oy - y * g.py) * H + p * 0.08; if (X > right - 8 || X < 8 || Y < H * 0.07 || Y > H * 0.86 || X > W - Math.min(W, H * 16 / 9) * 0.15 && Y < H * 0.26) return null; const e = el('i', '?'); e.style.left = X + 'px'; e.style.top = Y + 'px'; const go = () => { clearTimeout(hoverT); tell(k, t === 'emp' && map.marks[k] === 'wolf' ? 'roam' : t, X, Y, p); }; e.onhover = () => { go(); }; e.onclick = () => { const c = $id('card'); clearTimeout(hoverT); if (pinned && !c.hidden && c.dataset.k === k) return shut(); go(); pinned = true; }; return e; }).filter(Boolean)); if (!$id('card').hidden && !Object.hasOwn(map.nodes, $id('card').dataset.k)) shut(); areas();
}
function tell(k, t, X, Y, p) {
  const c = $id('card'), n = info[t] || ['숲속 공터', '아무 일도 일어나지 않는 빈 칸이에요.', '']; c.dataset.k = k; c.replaceChildren(el('b', n[0]), el('p', n[1])); if (n[2]) c.append(el('p', n[2])); if (map.marks[k] === 'acorn') c.append(el('p', '도토리 표시: 여기를 끝내면 희귀한 자연물을 얻어요.')); if (map.marks[k] === 'wolf' && t !== 'roam') c.append(el('p', "늑대 표시: 떠돌이 '주민'이 여기 있어요."));
  const s = route && route.val && route.L === map.L && route.k === map.k ? route.val[k] : null, i = route ? route.steps.findIndex(s => s.to === k) : -1; if (s != null || i >= 0) c.append(el('p', (s != null ? `추천 점수 ${s}점` : '') + (i >= 0 ? `${s != null ? ' · ' : ''}추천 경로의 ${i + 1}번째` : '')));
  if (t === 'enc') { const l = events.filter(e => e.f.includes(map.L)).map(e => e.t); if (l.length) { const m = el('p'); m.append(el('small', `${map.L}층에서 나올 수 있는 이벤트: ${l.join(', ')}`)); c.append(m); } }
  c.style.fontSize = Math.max(12, innerHeight * 0.019) + 'px'; c.hidden = false; const w = c.offsetWidth, h = c.offsetHeight; c.style.left = (X + 14 + w < innerWidth ? X + 14 : X - w - p * 0.6) + 'px'; c.style.top = Math.max(8, Math.min(innerHeight - h - 8, Y - h / 2)) + 'px'; areas();
}
$id('card').onclick = shut;
// 이벤트 선택지 옆에 결과를 적는다
let drops = [], spareAt = 0;
function tags() { const cost = o => /가공품 1개를 쓰고/.test(o.r), L = evt ? evt.o : [], opt = drops.find(o => o.opt), of = o => { if (!cost(o)) return null; const e = Math.min(1, ...L.filter(q => q.y > o.y + 0.02).map(q => q.y)); return drops.find(q => q.say && q.y > o.y && q.y < e); }, put = new Set(L.map(of)); // 선택지마다 내야 하는 가공품이 정해져 있으면 그 선택지 옆에 바로 적는다
  const dr = drops.filter(o => !o.opt && !put.has(o)).map(o => { const e = el('div', o.t); e.className = 'drop'; if (o.c) e.style.background = o.c; e.style.fontSize = Math.max(11, innerHeight * 0.019) + 'px'; e.style.left = o.x * innerWidth + 'px'; e.style.top = (o.y + 0.03) * innerHeight + 'px'; return e; }); $id('e').replaceChildren(...dr, ...L.map(o => { const u = of(o), e = el('div', u ? u.say : (goal && goal.pick.includes(o.n) ? `★ 엔딩 ${goal.n} ${goal.name}: 이걸 고르세요. ` : '') + ({ '!': '⚔ ', '?': '? ' }[o.k] || '') + o.r + (opt && /가공품 1개를 쓰고/.test(o.r) ? `. 추천: ${opt.t}` : '')); if (u && u.best) e.className = 'best'; e.style.setProperty('--c', u ? (u.best ? '#4ade80' : '#8a9097') : { '!': '#ff5a47', '+': '#4ade80', '-': '#ffb300', '?': '#f5f6f7', '.': '#8a9097' }[o.k]); e.style.fontSize = Math.max(11, innerHeight * 0.0195) + 'px'; e.style.left = (o.x > 0.74 ? 0.672 : 0.605) * innerWidth + 'px'; e.style.top = o.y * innerHeight + 'px'; return e; })); }
// 각뿔런 안내: 고를 분대, 입금이 끝났을 때, 맵에서 할 일
let farm = null, farmAt = null; function guide() { const l = []; if (farm && farm.tip && !farm.on && map && !evt) l.push([farm.tip, map.panel ? 0.36 : 0.5, map.panel ? 0.12 : 0.135]); if (farm && farm.on) { if (farmAt && farmAt.pick) l.push(['각뿔런은 이 분대', farmAt.pick[0], farmAt.pick[1] - 0.045]); else if (farmAt && farmAt.fresh === 'recruit') l.push(['아무거나 고르고 모집은 포기하세요', 0.5, 0.2]); else if (farmAt && farmAt.lim) l.push(['입금 끝! 나가서 탐험을 포기하고 다시 시작하세요', 0.63, 0.775]); else if (farm.say && map && !map.panel && !evt) l.push([farm.say, 0.5, 0.135]); }
  $id('f').replaceChildren(...l.map(([t, x, y]) => { const e = el('div', t); e.style.left = x * innerWidth + 'px'; e.style.top = y * innerHeight + 'px'; e.style.fontSize = Math.max(12, innerHeight * 0.021) + 'px'; return e; })); }
window.scan.on('farm', x => { farm = x; guide(); });
// 게임 맵 위에 추천 경로를 그린다. 읽은 맵과 경로의 맵이 같을 때만 그린다
function paint() {
  marks(); guide();
  const m = document.getElementById('m'), ok = map && route && route.L === map.L && route.k === map.k && route.from === map.pos && route.steps.length; beam = null; if (!ok) { m.replaceChildren(); if (!raf) raf = requestAnimationFrame(glow); return; }
  const W = innerWidth, H = innerHeight, g = map.geo, p = g.py * H, at = k => { const [x, y] = k.split(',').map(Number); return [(g.ox + x * g.px) * W, (g.oy - y * g.py) * H]; }, right = map.panel ? W * (map.rx || 0.72) : W, vis = ([x, y]) => x > 0 && x < right && y > H * 0.06 && y < H * 0.93;
  // 적 경로처럼 흐르는 주황 레이저. 선은 캔버스에, 번호와 이름표는 그 위에 그린다
  let h = '', a = at(route.from), ka = route.from; const seen = {}, segs = [], OR = '#ff6a1f', big = k => ['end', 'boss'].includes(map.nodes[k]), rad = k => p * (map.nodes[k] === 'emp' || !map.nodes[k] ? 0.1 : big(k) ? 0.36 : 0.26);
  route.steps.forEach((s, i) => { const b = at(s.to), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const low = (k, up) => up && map.nodes[k] && map.nodes[k] !== 'emp' ? (big(k) ? 0.46 : 0.33) * p : rad(k), dn = (b[1] - a[1]) / d; segs.push({ a, b, d, ra: i ? low(ka, dn > 0.5) : p * 0.12, rb: low(s.to, dn < -0.5), it: s.it });
    (seen[s.to] ||= []).push(i + 1); a = b; ka = s.to;
    if (s.land) { const c = at(s.land), e = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; segs.push({ a: b, b: c, d: e, ra: low(s.to, (c[1] - b[1]) / e > 0.5), rb: low(s.land, (c[1] - b[1]) / e < -0.5), it: true }); a = c; ka = s.land; (seen[ka] ||= []).push(i + 1); } });
  const ex = p * 0.12 + 14 * H / 720, bx0 = Math.max(0, Math.floor(Math.min(...segs.flatMap(s => [s.a[0], s.b[0]])) - ex)), by0 = Math.max(0, Math.floor(Math.min(...segs.flatMap(s => [s.a[1], s.b[1]])) - ex)), bx1 = Math.min(W, Math.ceil(Math.max(...segs.flatMap(s => [s.a[0], s.b[0]])) + ex)), by1 = Math.min(H, Math.ceil(Math.max(...segs.flatMap(s => [s.a[1], s.b[1]])) + ex));
  beam = { box: [bx0, by0, Math.max(1, bx1 - bx0), Math.max(1, by1 - by0)], base: null, segs, p, z: H / 720, right, top: H * 0.06, bottom: H * 0.93 }; if (!raf) raf = requestAnimationFrame(glow);
  // 순서 번호는 게임이 적어 둔 노드 이름 바로 앞에 이름표처럼 붙인다. 이름이 없는 빈칸은 바로 아래에 둔다
  const labels = []; for (const k in seen) { const [x, y] = at(k), n = seen[k], first = route.steps[0].to === k, q = Math.min(p, H * 0.135), r = Math.max(rad(k), p * 0.2) + q * 0.03; if (!vis([x, y])) continue;
    const t = map.nodes[k], end = ['end', 'boss', 'trail'].includes(t), nm = !t || t === 'emp' ? '' : info[t]?.[0] || '', cw = (g.ch * H || 0.0101 * H + 0.046 * p) * (end ? 1.36 : 1), lw = nm.replace(/[ ']/g, '').length * cw + (nm.split(' ').length - 1) * cw * 0.3;
    const z = Math.max(H * 0.021, Math.min(H * 0.032, p * 0.118)) * (first ? 1.16 : 1), bw = z * (0.9 + 0.6 * (n.length - 1)), bx = nm ? x - lw / 2 - p * 0.025 - bw : x - bw / 2, by0 = (nm ? y + p * (end ? 0.347 : 0.226) : y + p * 0.1 + z * 0.62) - z / 2, by = Math.min(by0, H * 0.872 - z), c = z * 0.2;
    // 다음 칸 조준 표시: 노드를 가운데 둔 정사각형. 노드에만 딱 맞추고 번호와 이름은 바로 아래에 닿지 않게 둔다
    const R = p * (big(k) ? 0.31 : nm ? 0.215 : 0.13), cy = Math.min(y, by - q * 0.024 - R); if (first) { const l = R * 0.3, D = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => `M${x + u * R} ${cy + v * (R - l)}V${cy + v * R}H${x + u * (R - l)}`).join(''); h += `<path d="${D}" style="stroke-linejoin:miter" stroke="#0f1011" stroke-width="${q * 0.05}"/><path d="${D}" style="stroke-linejoin:miter" stroke="${OR}" stroke-width="${q * 0.026}"/>`; }
    h += `<path d="M${bx} ${by}H${bx + bw - c}L${bx + bw} ${by + c}V${by + z}H${bx}Z" style="fill:${first ? OR : '#0f1011'}" stroke="${first ? '#0f1011' : OR}" stroke-width="${Math.max(1.4, z * 0.07)}"/><text style="fill:${first ? '#0f1011' : '#fff'}" x="${bx + bw / 2}" y="${by + z * 0.83}" font-size="${z * 0.94}">${n.join('·')}</text>`;
    const st = route.steps[n[0] - 1]; if (st.to === k && (st.it && st.name || st.end)) { const f = Math.max(12, H * 0.017), t = [st.it && st.name ? String(st.name).replace(/[<&']/g, '') + (!first ? '' : st.free ? ' · 행동력 0' : ' 사용') : '', st.end ? '엔딩 ' + st.end + (goal && goal.name ? ' ' + goal.name : '') : ''].filter(Boolean).join(' · '), w = t.replace(/ /g, '').length * f * 0.92 + (t.split(' ').length - 1) * f * 0.3 + f, hh = f * 1.6, ty0 = Math.max(H * 0.065, (first ? cy - R : y - r) - f * 0.35 - hh); let ty = ty0; for (let i = 0; i < 4 && labels.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - ty) < hh); i++) ty -= hh * 1.08; labels.push([x, ty, w]); h += `<rect x="${x - w / 2}" y="${ty}" width="${w}" height="${hh}" fill="${st.end ? '#f5f6f7' : OR}" stroke="#0f1011" stroke-width="${f * 0.12}"/><text class="t" style="fill:#0f1011;stroke:none" x="${x}" y="${ty + hh * 0.72}" font-size="${f}">${t}</text>`; } }
  m.innerHTML = h;
}
let beam = null, raf = 0, lastT = 0, flow = true;
function glow(t) {
  const c = document.getElementById('l'); if (!beam) { raf = 0; c.width = c.width; return; } raf = requestAnimationFrame(glow); if (t - lastT < 30 || veil || !flow && beam.base) return; lastT = t; // 초당 30번이면 충분하다. 감춰 둔 동안에는 그리지 않는다
  const q = Math.min(devicePixelRatio || 1, 1440 / innerHeight), [X0, Y0, BW, BH] = beam.box, W = Math.round(BW * q), H = Math.round(BH * q); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } if (c.dataset.b !== beam.box.join()) { c.dataset.b = beam.box.join(); Object.assign(c.style, { left: X0 + 'px', top: Y0 + 'px', width: BW + 'px', height: BH + 'px' }); }
  const { segs, p, z } = beam, clipTo = k => { k.setTransform(q, 0, 0, q, -X0 * q, -Y0 * q); k.beginPath(); k.rect(0, beam.top, beam.right, beam.bottom - beam.top); k.clip(); }; let g = c.getContext('2d'); const main = g;
  let L = 0; for (const s of segs) { s.s = L; L += s.d; } const pt = (s, v) => [s.a[0] + (s.b[0] - s.a[0]) * v / s.d, s.a[1] + (s.b[1] - s.a[1]) * v / s.d];
  // 구간 [x, y]를 노드 그림을 비켜 가며 긋는다. 밝기는 op(위치)로 정하고, 굵기는 맵 확대와 상관없이 화면 크기에만 맞춘다
  const part = (x, y, w, rgb, op) => { for (const s of segs) { const f = Math.max(x - s.s, s.ra), e = Math.min(y - s.s, s.d - s.rb); if (e <= f) continue; const A = pt(s, f), B = pt(s, e), gr = g.createLinearGradient(...A, ...B); for (let i = 0; i <= 4; i++) gr.addColorStop(i / 4, `rgba(${rgb},${op(s.s + f + (e - f) * i / 4).toFixed(3)})`); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineWidth = w; g.strokeStyle = gr; g.stroke(); } };
  // 움직이지 않는 바탕 선은 한 번만 그려 두고 다시 쓴다
  if (!beam.base) { const b = new OffscreenCanvas(W, H); g = b.getContext('2d'); clipTo(g); g.lineCap = 'round'; for (const [w, o] of [[11, 0.05], [8, 0.07], [5.5, 0.1], [3.6, 0.16]]) part(0, L, w * z, '255,96,20', () => o);
  for (const s of segs) { if (s.d <= s.ra + s.rb) continue; g.setLineDash(s.it ? [7 * z, 6 * z] : []); g.beginPath(); g.moveTo(...pt(s, s.ra)); g.lineTo(...pt(s, s.d - s.rb)); g.lineWidth = 1.5 * z; g.strokeStyle = 'rgba(255,150,84,.85)'; g.stroke(); } beam.base = b; g = main; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(beam.base, 0, 0); g.save(); clipTo(g); g.lineCap = 'round';
  const tail = Math.max(p * 1.2, 130 * z), span = L + tail, n = Math.max(1, Math.round(L / Math.max(p * 3, 330 * z))), v = Math.max(p * 1.9, 210 * z) / 1000;
  for (let i = 0; i < n; i++) { const head = flow ? (t * v + i * span / n) % span : -1e6, o = k => x => k * Math.max(0, Math.min(1, 1 - (head - x) / tail)) ** 1.7;
    for (const [w, k] of [[14, 0.1], [10, 0.16], [7, 0.26], [4.4, 0.55]]) part(head - tail, head, w * z, '255,90,16', o(k)); part(head - tail * 0.55, head, 2.6 * z, '255,214,150', x => Math.max(0, 1 - (head - x) / (tail * 0.55))); part(head - tail * 0.2, head, 2 * z, '255,255,255', x => Math.max(0, 1 - (head - x) / (tail * 0.2))); }
  g.restore();
}
const unmap = () => { shot0 = null; if (map) { map = null; goneAt = performance.now(); paint(); } lift(); };
// ---------- 맵이 움직이는 동안: 표시를 바로 감추고, 멈추면 글자를 읽지 않고 그림만으로 다시 맞춘다 ----------
let seenW = -1, shot0 = null, veil = 0, down = false, upAt = 0, calm = 0, prevW = null, guess = null, tries = 0; const tc = new OffscreenCanvas(TRACK.W, TRACK.H), tx = tc.getContext('2d', { willReadFrequently: true });
const tiny = (src, ...a) => { tx.drawImage(src, ...a, 0, 0, TRACK.W, TRACK.H); return TRACK.gray(tx.getImageData(0, 0, TRACK.W, TRACK.H).data); };
const lift = () => { if (!veil) return; veil = 0; document.body.classList.remove('veil'); areas(); }, hide = () => { if (!map || !shot0) return; if (!veil) { document.body.classList.add('veil'); if (!$id('card').hidden) shut(); } veil = performance.now(); calm = 0; guess = null; tries = 0; areas(); };
// 화면이 달라 보여도 맵이 제자리면 표시를 그대로 둔다 (배경 움직임, 알림, 밝기 변화)
const steady = r => { if (!map || !shot0 || veil) return false; const f = TRACK.find(shot0, map, tiny(v, r.x, r.y, r.w, r.h)); return !!(f && f.ok && Math.abs(f.geo.ox - map.geo.ox) < 0.004 && Math.abs(f.geo.oy - map.geo.oy) < 0.006 && Math.abs(f.geo.py - map.geo.py) < 0.01); };
let paused = false, pauseT = 0, misses = 0, goneAt = 0;
// 이동 방식과 부품 상자는 끌어 내리는 동안에도 얼마나 움직였는지 재어 둔다
const LISTAT = { move: [0.75, 0.97, 0.3, 0.84], box: [0.08, 0.58, 0.2, 0.82] }; let listK = '', listG = null, listN = -1, listM = 0, listA = 0; const listOff = () => { if (listK) { listK = ''; listG = null; } };
window.scan.on('press', x => { down = !!x; upAt = performance.now(); if (x) hide(); });
function watch() {
  if (listK && on && !paused && stream && v.readyState >= 2) { const r = region(v.videoWidth, v.videoHeight), n = v.getVideoPlaybackQuality().totalVideoFrames; if (r && n !== listN) { listN = n; const g = tiny(v, r.x, r.y, r.w, r.h); if (listG) { const m = LIST.shift(listG, g, ...LISTAT[listK]); if (m === null) listM = null; else if (m && listM !== null) { listM += m; } if (m !== 0) { done = false; still = 0; } } listG = g; } }
  if (!on || paused || !map || !shot0 || !stream || v.readyState < 2) return; const r = region(v.videoWidth, v.videoHeight); if (!r) return; const now = performance.now();
  const n = v.getVideoPlaybackQuality().totalVideoFrames; if (n === seenW && !veil) return; seenW = n; const d = peek(r), step = prevW ? diffOf(d, prevW) : 9; prevW = d;
  if (!veil) { if (ref && diffOf(d, ref) > 3) { done = false; if (steady(r)) ref = d; else { ref = null; hide(); } } return; }
  if (!down && now - veil > 3500) { unmap(); done = false; return; } // 오래 못 맞추면 감춘 채로 두지 말고 글자부터 다시 읽는다
  if (step > 3) { calm = 0; guess = null; if (now - veil > 6000) unmap(); return; } if (down && now - upAt < 5000 || now - upAt < 200 || ++calm < 2) return;
  const f = TRACK.find(shot0, map, tiny(v, r.x, r.y, r.w, r.h)); if (!f || !f.ok) { guess = null; if (++tries > 9) unmap(); return; }
  const g = guess; guess = f.geo; if (!g || Math.abs(g.ox - f.geo.ox) + Math.abs(g.oy - f.geo.oy) > 0.002 || g.px !== f.geo.px) return;
  shot0 = tiny(v, r.x, r.y, r.w, r.h); map = { ...map, geo: f.geo, panel: f.side }; ref = d; idle = Math.min(idle, 0); quickN = 0; const p0 = map.pos; follow(r, true); if (map.pos === p0) paint(); lift();
}
const clear = (keep, r) => { if (keep && map && shot0) { if (!ref && !(r && steady(r))) hide(); } else unmap(); if (evt || drops.length) { evt = null; drops = []; tags(); say('sense', { event: null }); }  if (last.length || sent !== '[]') { last = []; draw(); } };
let phase = 'idle', generation = 0;
function report(value) {
  if (phase !== value) { phase = value; say('phase', value); }
}
function stop() { generation++; report(paused && on ? 'pause' : 'idle'); stream?.getTracks().forEach(t => t.stop()); stream = null; v.srcObject = null; prev = null; clear(); }
async function start(id) {
  stop(); cur = id; if (!id) return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: id, maxWidth: 1920, maxHeight: 1200, maxFrameRate: 10 } } });
    if (cur !== id) { stream.getTracks().forEach(t => t.stop()); return; }
    stream.getVideoTracks()[0].onended = () => { if (cur === id) { stop(); say('lost'); } }; v.srcObject = stream; await v.play(); black = 0; say('status', 'watching');
  } catch (e) { if (cur !== id || e.name === 'AbortError') return; console.error('capture ' + e.name + ' ' + e.message); stop(); say('status', 'capture-failed'); say('lost'); }
}
let geo = null; // 캡처 화면 안에서 게임 화면이 차지하는 부분
function region(fw, fh) {
  if (!geo) return null; const { outer: o, client: c, screen: s } = geo;
  if (s) { const k = fw / s.width; return { x: (c.x - s.x) * k, y: (c.y - s.y) * k, w: c.width * k, h: c.height * k }; }
  // 창 캡처는 환경에 따라 제목 줄이 들어 있거나 빠져 있다. 비율이 더 가까운 쪽으로 판단한다
  const asOuter = Math.abs(fw / fh - o.width / o.height), asClient = Math.abs(fw / fh - c.width / c.height);
  if (asClient < asOuter) return { x: 0, y: 0, w: fw, h: fh };
  const k = fw / o.width; return { x: Math.max(0, (c.x - o.x) * k), y: Math.max(0, (c.y - o.y) * k), w: Math.min(fw, c.width * k), h: Math.min(fh, c.height * k) };
}
// 맵이 그대로 있는 동안에는 글자를 다시 읽지 않고 현재 위치만 자주 확인한다
let fc = null, fx = null;
const pc = new OffscreenCanvas(96, 96), px2 = pc.getContext('2d', { willReadFrequently: true });
function here(r) { // 현재 칸 둘레만 잘라 사람 그림이 그대로 있는지 본다
  if (!map || !map.pos) return false; const [x, y] = map.pos.split(',').map(Number), g = map.geo, p = g.py * r.h, X = r.x + (g.ox + x * g.px) * r.w, Y = r.y + (g.oy - y * g.py) * r.h, s = p * 0.8; px2.fillRect(0, 0, 96, 96); px2.drawImage(v, X - s / 2, Y - s / 2, s, s, 0, 0, 96, 96);
  return MAPREAD.person(px2.getImageData(0, 0, 96, 96), 48, 48, 96 / 0.8) > 0.34;
}
function follow(r, sure) {
  if (!sure && here(r)) { quickN = 0; return; }
  const w = Math.round(r.w), h = Math.round(r.h); if (!fc || fc.width !== w || fc.height !== h) { fc = new OffscreenCanvas(w, h); fx = fc.getContext('2d', { willReadFrequently: true }); } fx.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, w, h);
  const I = fx.getImageData(0, 0, w, h), pos = MAPREAD.where(I, map); if (!pos || pos === map.pos) { quickN = 0; return; } if (!sure && pos !== quickPos) { quickPos = pos; quickN = 1; return; } if (!sure && ++quickN < 2) return; quickN = 0;
  map.pos = pos; done = false; idle = -4; still = 0; say('map', { quick: true, ok: true, L: map.L, k: map.k, pos, ap: map.apAt ? MAPREAD.ap(null, I, map.apAt, BAR.scale(I.width, I.height)) : null }); paint();
}
// 못 읽은 화면은 원인을 찾을 수 있게 앱 폴더에 남긴다 (종류마다 최근 3장)
let apMiss = 0; const shot = (k, c) => c.convertToBlob({ type: 'image/jpeg', quality: 0.9 }).then(b => b.arrayBuffer()).then(b => say('shot', { k, b: new Uint8Array(b) }));
async function tick() {
  if (!on || paused || !ready || !stream || v.readyState < 2 || !v.videoWidth) return;
  const r = region(v.videoWidth, v.videoHeight); if (!r || r.w < 300) return;
  const d = peek(r); let diff = 0, sum = 0;
  for (let i = 0; i < d.length; i += 4) { sum += d[i] + d[i + 1] + d[i + 2]; if (prev) diff += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]); }
  const first = !prev; if (ref && diffOf(d, ref) > 4) { done = false; if (steady(r)) ref = d; else { ref = null; hide(); } if (evt || drops.length) { evt = null; drops = []; tags(); } } else if (ref && map && !veil) follow(r); if (!busy && barRef && low(d, barRef) > 5) { barRef = null; done = false; } if (busy) return; prev = d; diff /= 64 * 36 * 3; sum /= 64 * 36 * 3;
  if (sum < 0.5) { if (++black === 25) say('black'); } else black = 0;
  if (first || diff > 5) { report('idle'); if (farmAt) { farmAt = null; guide(); } still = 0; done = false; if (diff > 14) clear(true, r); return; }
  still++; idle++; 
  // 화면이 멈췄을 때 한 번 읽고, 그 뒤로는 3초마다 다시 확인한다
  if (still < 1 || idle < 0 || done && idle < (!map && performance.now() - goneAt < 30000 || listK ? 6 : recheck ? 8 : apMiss && apMiss < 6 ? 5 : (map && !map.panel ? 30 : 15) * (same(d) ? 3 : 1))) return;
  const cycle = generation;
  let result = 'idle';
  report('busy');
  let later = null; busy = true; recheck = false; idle = 0; barRef = d; readD = d; const listT = listM; if (listK) listM = 0; // 읽는 동안 더 움직인 만큼은 다음 읽기 몫으로 둔다
  try {
    const w = Math.round(r.w), h = Math.round(r.h), c = new OffscreenCanvas(w, h), cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, w, h); const shotC = tiny(c, 0, 0, w, h); // 아래에서 c를 새 화면으로 덮어쓸 수 있어 지금 떠 둔다
    const own = window.OWN ? OWN() : []; const res = await OCR.scan(c, w, h, own); if (own.length) { const mine = (x, y) => own.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]); res.texts = res.texts.filter(t => !mine(t.x / w, t.y / h)); res.hits = res.hits.filter(t => !mine(t.x + t.w / 2, t.y + t.h / 2)); } done = true; if (on && stream) { last = res.hits; draw(); }
    const I = cx.getImageData(0, 0, w, h), bar = await BAR.scan(res.texts, c, I, OCR.read); if (!on || !stream) return; { const why = bar ? bar.fail || '' : ''; if (why) { if (why + bar.at !== barNote) { barNote = why + bar.at; say('note', 'bar ' + why + ' at ' + bar.at + ' frame ' + w + 'x' + h); } if (++barBad === 4) shot('bar', c); } else if (bar) { barBad = 0; if (!barNote.startsWith('ok')) { barNote = 'ok'; say('note', 'bar ok ' + bar.count + ' unknown ' + bar.unk + ' at ' + bar.at + ' frame ' + w + 'x' + h); } } }
    const plain = b => { const { num, ...r } = b; return r; };
    if (bar && !bar.fail) { say('bar', plain(bar)); const sg = bar.count + ':' + bar.list.map(q => q.i); if (sg !== barSig) { // 달라졌으면 새 화면으로 곧바로 한 번 더 확인한다
        later = async () => { await new Promise(f => setTimeout(f, 350)); if (!on || !stream) return; cx.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, w, h); const again = await BAR.scan(res.texts, c, cx.getImageData(0, 0, w, h), OCR.read); if (!on || !stream) return; if (again && !again.fail) { say('bar', plain(again)); barSig = again.count + ':' + again.list.map(q => q.i); } }; } }
    const se = SENSE.read(res.texts, res.hits, w, h, Date.now() - spareAt < 9e4); if (se.event && se.spare) spareAt = Date.now(); evt = se.event || null; tags(); farmAt = se.farm || null; guide(); const out = { inspect:await inspectBag(res,c,w,h), ...(se.farm ? { farm: se.farm } : {}), event: evt, broke: !!se.broke, shopNow: !!se.shop, ...(se.spare ? { spare: se.spare } : {}) };
    const now0 = Date.now(), got = id => { if (now0 - (gainAt[id] || 0) > 8000) { gainAt[id] = now0; (out.gain ||= []).push(id); } };
    if (se.gain && se.gain !== lastGain) got(se.gain); lastGain = se.gain || null;
    if (se.shop) for (const k in se.shop) { const q = shopSeen[k] ||= { sold: se.shop[k], n: 0 }; if (se.shop[k] && !q.sold) { q.sold = true; q.n = 0; got(k.split('@')[0]); } else if (!se.shop[k] && q.sold) { if (++q.n >= 2) { q.sold = false; q.n = 0; } } else q.n = 0; } else shopSeen = {};
    if (se.box) { drops = drops.filter(o => se.box.tiles.some(t => t.n === o.n && Math.abs(t.x - o.x) < 0.02 && Math.abs(t.y - o.y) < 0.02)); const tl = se.box.tiles; if (bar && bar.num) for (const t of tl) { const q = bar.q || 1; t.p = await bar.num(Math.max(0, t.x) + 0.085 * q, t.y + 0.175 * q, 0.05 * q, 0.05 * q); } out.tiles = tl; { const n = bar && bar.parts ? bar.parts[0] - bar.parts[1] : 0; out.over = n > 0 ? n : se.box.limit || bar && bar.over ? 1 : 0; out.sell = !!se.box.sell; } } else if (!se.spare && drops.length) { drops = []; tags(); }
    if (se.box) { const cnt = bar && bar.parts ? bar.parts[0] : 0, fresh = listK !== 'box'; if (fresh) { if (performance.now() - listA > 4000 || !listA) LIST.reset('box'); listK = 'box'; listG = shotC; listM = 0; } const l = LIST.add('box', se.box.tiles.map(t => ({ id: SENSE.idOf(t.n) || t.n, n: 1, x: t.x, y: t.y })), 0.2, 0.84, fresh ? null : listT, Date.now()); listA = performance.now();
      const got = {}; if (l) for (const q of l.rows) if (SENSE.isId(q.id)) got[q.id] = (got[q.id] || 0) + 1; const joined = l && (!l.gap || l.count === cnt), seen = joined ? l.count : se.box.n, of = cnt && cnt < seen && cnt + 10 >= seen ? cnt + 10 : cnt, ys = se.box.tiles.map(t => t.y); // 붉은 '13'은 앞의 1을 놓쳐 3으로 읽힐 때가 있다
      if(joined&&seen===of)out.partNames=l.rows.map(q=>q.id);
      out.box = { got: joined ? got : se.box.got, seen, of, full: seen > 0 && (seen === of || !(of > seen) && Math.min(...ys) < 0.18 && Math.max(...ys) < 0.5) }; }
    { const k = JSON.stringify([out.inspect,out.partNames,out.farm, out.event && [out.event.t, out.event.o.map(o => o.n)], out.gain, out.box, out.broke, out.shopNow, out.tiles && out.tiles.map(t => t.n + t.p), out.over, out.spare]); if (k !== senseKey || out.gain) { senseKey = k; say('sense', out); } }
    let m = se.farm || se.event || se.shop || se.box || se.gain ? null : MAPREAD.read(res.texts, I, hint); const ch = m && MAPREAD.glyph(res.texts, I.width, I.height);
    if (m && m.byk && !m.sure && !m.few) { // 한 화면으로 모양을 정하지 못하면 여러 화면의 점수를 더한다
      if (votes.L !== m.L) { votes = { L: m.L, s: {} }; views = new Set(); } const vk = Object.entries(m.nodes).filter(q => q[1] !== 'emp').map(q => q[1]).sort().join() + Math.round(m.geo.ox * 20) + ',' + Math.round(m.geo.oy * 12); if (!views.has(vk)) { views.add(vk); const all = new Set([...Object.keys(votes.s), ...Object.keys(m.byk)]); for (const k of all) votes.s[k] = (votes.s[k] ?? (views.size > 1 ? -8 * (views.size - 1) : 0)) + Math.max(-8, m.byk[k] ?? -8); }
      const s = Object.entries(votes.s).sort((a, b) => b[1] - a[1]); if (views.size > 1 && s.length && (!s[1] || s[0][1] - s[1][1] >= 5)) { const n = MAPREAD.read(res.texts, I, { L: m.L, k: +s[0][0], nodes: {}, firm: true }); if (n && n.k === +s[0][0] && !n.tie) { m = n; m.sure = true; } } }
    const moved = () => diffOf(peek(r), d) >= 4; // 읽는 동안 화면이 바뀌었으면 지난 화면의 결과로 지우지 않는다
    const other = se.farm || se.event || se.shop || se.box; if (m && m.ok) misses = 0; // 글자를 한두 번 못 읽어도 맵 그림이 그대로면 지우지 않는다
    if (listK && !se.box && !(m && m.items)) { if (listK === 'box' && performance.now() - listA > 2500 || listK === 'move') listOff(); }
    if (!m) { if (map && moved()) done = false; else if (!other && ++misses < 4 && steady(r)) { done = false; idle = -10; } else unmap(); } else { if (m.geo) m.geo.ch = ch; m.ok = !!m.nodes && (m.sure || !m.tie && !!hint && hint.L === m.L && hint.k === m.k); m.ap = MAPREAD.ap(res.texts, I, null, BAR.scale(w, h)); m.apAt = MAPREAD.apAt(res.texts, I); m.gear = MAPREAD.gear(I, m.apAt, BAR.scale(w, h)); apMiss = m.nodes && m.ap === null ? apMiss + 1 : 0; if (apMiss === 3 && m.apAt) shot('ap', c); nulls = m.ok && !m.pos ? nulls + 1 : 0; m.lost = nulls > 1; { const k = [m.L, m.k, m.pos].join(); if (m.ok && m.pos && k !== readKey) { readKey = k; recheck = true; } } /* 옮긴 직후에는 주민 표시가 늦게 뜰 수 있어 한 번 더 읽는다 */ if (!on || !stream) return;
      const now = peek(r), still2 = diffOf(now, d) < 4; if (!still2) done = false;
      if (!m.ok && map && (!still2 || m.L === map.L && ++misses < 4 && steady(r))) {} else if (!m.ok) { map = null; shot0 = null; lift(); } else if (still2) { map = m; ref = now; shot0 = shotC; lift(); } else if (map && !veil && map.L === m.L && map.k === m.k) { m.geo = { ...map.geo, ch: map.geo.ch || 0 }; m.panel = map.panel; m.pos = map.pos; map = m; } else { map = m; ref = null; shot0 = shotC; hide(); } if (m.items) { const fresh = listK !== 'move'; if (fresh) { LIST.reset('move'); listK = 'move'; listG = shotC; listM = 0; } const p = m.items, l = LIST.add('move', p.rows, 0.33, 0.9, fresh ? null : listT, Date.now()); p.sum = true; p.joined = false; p.end = false; if (l && (!l.gap || l.rows[0].id === 'foot')) { const got = {}, open = new Set(); for (const q of l.rows) { if (q.id === 'foot') continue; if (q.n == null) open.add(q.id); else got[q.id] = (got[q.id] || 0) + q.n; } if (p.got.pig && !got.pig) got.pig = p.got.pig; const copies={};for(const q of l.rows)if(q.id!=="foot"&&q.n!=null)(copies[q.id]??=[]).push(q.n);Object.assign(p, { copies, got, cut: [...open], joined: l.rows[0]?.id === 'foot', end: p.bottom && !p.low, sum: true }); } } else if (listK === 'move') listOff();
      if (m.ok || m.nodes) say('map', m); paint(); }
    if (m?.ok || other || se.gain || se.spare || se.broke || res.hits.length || (bar && !bar.fail)) result = 'ok';
    if (moved()) result = 'idle';
  } catch (e) { console.error(e); result = 'error'; } finally {
    if (later) try { await later(); } catch (e) { console.error(e); result = 'error'; }
    busy = false;
    if (cycle === generation && stream && on && !paused) {
      if (result === 'ok' && later && diffOf(peek(r), d) >= 4) result = 'idle';
      report(result);
    }
  }
}
window.scan.on('state', s => { const k = s.cover, q = v => (v * 100).toFixed(2) + '%'; document.body.style.clipPath = k ? `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${q(k.x)} ${q(k.y)},100% ${q(k.y)},100% ${q(k.b)},${q(k.x)} ${q(k.b)},${q(k.x)} ${q(k.y)})` : ''; if (on !== s.on || paused !== !!s.pause) { generation++; report('idle'); }
  on = s.on; floor = s.floor; geo = s.geo; if (!!s.pause !== paused) { paused = !!s.pause; report(paused && on ? 'pause' : 'idle'); clearTimeout(pauseT); if (paused) pauseT = setTimeout(() => { if (paused) { stop(); cur = null; } }, 180000); else { prev = null; prevW = null; idle = 0; done = false; } } /* 다른 창을 보는 동안에는 쉬기만 하고, 돌아오면 바로 이어서 한다 */ if (paused && !stream) return; if (!on) { if (stream) stop(); cur = null; } else if (s.source !== cur) start(s.source); else if (last.length) draw(); });
let routeKey = ''; window.scan.on('route', x => { const k = JSON.stringify(x); if (k === routeKey) return; routeKey = k; route = x; if (x) goal = x.end; paint(); }); window.scan.on('hint', x => { hint = x; }); window.scan.on('flow', x => { flow = x !== false; }); window.scan.on('drop', x => { drops = Array.isArray(x) ? x : []; tags(); }); window.scan.on('ask', x => { ask = x !== false; paint(); });
addEventListener('resize', () => { tags(); if (last.length) draw(); paint(); });
(async () => { try { const items = await (await fetch('items.json')).json(); relicNames=items.filter(a=>a.k==="소장품").map(a=>a.n);const js = async f => (await fetch(f)).json(); MAPREAD.init(await js('maps.json'), OCR.nearest, await js('marks.json')); BAR.init(await (await fetch('icons.bin')).arrayBuffer()); BAR.initBands(await (await fetch('bands.bin')).arrayBuffer()); events = await js('events.json'); info = await js('nodeinfo.json'); SENSE.init(events, OCR.nearest); await OCR.init(location.origin === 'null' ? 'bf://app/' : location.origin + '/', items, crossOriginIsolated ? Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) >> 2)) : 1, window.TEAM || 1); ready = true; say('status', 'ready'); setInterval(tick, 200); setInterval(watch, 60); } catch (e) { console.error(e); say('status', 'model-failed'); } })();

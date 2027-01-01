// 글자 인식 결과에서 이벤트 선택지, 획득 창, 상점, 부품 상자를 알아낸다
const SENSE = (() => {
  // 화면이 16:9보다 길면(휴대폰) 게임 메뉴는 크기를 그대로 두고 모서리나 가운데에 붙는다. 16:9에서는 W * f와 같다
  const VW = (W, H) => Math.min(W, H * 16 / 9), RX = (W, H, f) => W - (1 - f) * VW(W, H), CX = (W, H, f) => W / 2 + (f - 0.5) * VW(W, H), LX = (W, H, f) => f * VW(W, H);

  let ev, titles, near, parts; const byName = {};
  const MOVE = { remote: '간이 리모컨', prin: '구조적 원리', pack: '일회용 제트팩', snow: '엄마의 녹은 눈', spring: '헤비 스프링', eng: '표준 엔진', exo: '외골격 시제품', hover: '에어쿠션 안장', wheel: '폐기된 바퀴', leg: '폐기된 의족', tent: '캔낫의 촉수', pig: '꼬마 팔계' };
  function init(events, nearest) { ev = events; near = nearest; titles = ev.map(e => e.t); parts = Object.values(MOVE); for (const k in MOVE) byName[MOVE[k]] = k; }
  const has = (T, r, f = () => true) => T.some(t => r.test(t.s.replace(/\s/g, '')) && f(t));
  function event(T, W, H) {
    const L = T.filter(t => t.x > LX(W, H, 0.1) && t.x < LX(W, H, 0.42) && t.y > H * 0.5 && t.y < H * 0.8), R = T.filter(t => t.x > RX(W, H, 0.6) && t.y > H * 0.08 && t.y < H * 0.86); let e = null;
    for (const t of L) { const n = near(t.s, titles, 0.26); if (n) { e = ev[titles.indexOf(n)]; break; } }
    const pick = q => { const l = q.o.map(o => o[0]), out = []; for (const t of R) { const n = near(t.s, l, 0.3); if (n && !out.some(o => o.n === n && Math.abs(o.y - t.y / H) < 0.02)) { const o = q.o.find(o => o[0] === n); out.push({ n, r: o[1], k: o[2], x: t.x / W, y: t.y / H }); } } return out; };
    if (e) { const o = pick(e); return o.length ? { t: e.t, o } : null; }
    let b = null; for (const q of ev) { const o = pick(q).filter(o => !['떠난다', '무시한다', '받는다'].includes(o.n)); if (o.length >= 2 && (!b || o.length > b.o.length)) b = { t: q.t, o }; } return b;
  }
  // 획득 창: 가운데에 '가공품' 표시와 이름, 설명이 뜬다
  function gain(T, W, H) {
    const tag = T.find(t => /가공품/.test(t.s.replace(/\s/g, '')) && t.s.replace(/\s/g, '').length < 6 && t.x > CX(W, H, 0.33) && t.x < CX(W, H, 0.43) && t.y > H * 0.31 && t.y < H * 0.42); if (!tag || has(T, /구매|판매|받는다|나가기|취소/)) return null;
    for (const t of T) if (t.x > CX(W, H, 0.43) && t.x < CX(W, H, 0.62) && Math.abs(t.y - tag.y) < H * 0.06) { const n = near(t.s, parts, 0.3); if (n) return byName[n]; } return null;
  }
  // 상점: 이름과 그 아래 '매진' 글자
  function shop(T, W, H) {
    if (!has(T, /나가기/) || !has(T, /구매/) || !has(T, /판매/, t => t.x > CX(W, H, 0.7) && t.y < H * 0.25)) return null; const o = {}, sold = T.filter(t => /매진/.test(t.s));
    for (const t of T) { const n = near(t.s, parts, 0.3); if (!n || t.x < CX(W, H, 0.33)) continue; o[byName[n] + '@' + Math.round(t.x / W * 7) + ',' + Math.round(t.y / H * 4)] = sold.some(q => Math.abs(q.x - t.x) < VW(W, H) * 0.07 && q.y > t.y && q.y - t.y < H * 0.15); } return o;
  }
  // 부품 상자(판매, 폐기): 왼쪽 격자에 가진 부품이 모두 나온다
  function box(T, hits, W, H) {
    const got = {}, L = hits.filter(h => h.k === '부품' && (h.x + h.w / 2) * W < CX(W, H, 0.6) && h.y < 0.85);
    if (!has(T, /비우기/, t => t.x > CX(W, H, 0.55) && t.x < CX(W, H, 0.72) && t.y > H * 0.75)) { // 하단 '부품 상자'를 눌러 연 화면은 단추가 다를 수 있어, 네 칸짜리 격자에 부품 이름과 '가격'이 놓였는지로도 안다
      const col = h => (h.x * W - CX(W, H, 0.027)) / (CX(W, H, 0.1445) - CX(W, H, 0)); const on = L.filter(h => { const c = col(h); return c > -0.12 && c < 3.2 && Math.abs(c - Math.round(c)) < 0.12; });
      const namedBox = has(T, /부품\s*상자/, t => t.y < H * 0.3) && !has(T, /구매|이동\s*방식/);
      if (on.length < (namedBox ? 1 : 2) || on.length < L.length || !on.some(h => Math.round(col(h)) === 0) || !namedBox && T.filter(t => /^가.?격$/.test(t.s.replace(/\s/g, '')) && t.x < CX(W, H, 0.6)).length < 2) return null; } for (const h of L) { const n = near(h.n, parts, 0.15); if (n) got[byName[n]] = (got[byName[n]] || 0) + 1; } return { n: L.length, got, sell: has(T, /판매/, t => t.x > CX(W, H, 0.7) && t.y > H * 0.75), limit: has(T, /초과/), tiles: L.map(h => ({ n: h.n, x: h.x, y: h.y + h.h / 2 })) };
  }
  // 가공품 하나를 내야 하는 이벤트: 화면에 이름이 보이는 가공품을 모두 찾는다
  const like = (s, p) => { for (let i = 0; i + p.length <= s.length; i++) { let d = 0; for (let j = 0; j < p.length && d < 2; j++) if (s[i + j] !== p[j]) d++; if (d < (p.length > 4 ? 2 : 1)) return true; } return false; };
  const COST = /가공품1개를쓰고/;
  function spare(T, hits, W, H, e, hot) {
    if (!(e && e.o.some(o => COST.test(o.r.replace(/\s/g, ''))) || hot && !e)) return null; if (has(T, /구매|이동방식|판매/)) return null;
    const out = [], put = (n, x, y) => { if (!out.some(o => o.n === n && Math.abs(o.x - x) < 0.05 && Math.abs(o.y - y) < 0.05)) out.push({ n, x, y }); }, q = s => s.replace(/[\s'‘’]/g, '');
    for (const h of hits) if (h.k === '부품') put(h.n, h.x, h.y + h.h / 2); const all = [...parts, '꼬마 팔계'];
    for (const t of T) { const s = q(t.s), n = all.find(p => like(s, q(p))); if (n) put(n, t.x / W, t.y / H); }
    return e || out.length > 1 ? out : null;
  }
  const broke = (T, W, H) => has(T, /가공품이파괴/, t => t.x > RX(W, H, 0.75) && t.y < H * 0.4) || has(T, /파괴$/, t => t.x > RX(W, H, 0.8) && t.y < H * 0.4);
  // 각뿔런: 새 판의 분대·모집 화면, 상점의 투자 화면, 첫 화면에 적힌 잔액을 읽는다
  const flat = t => t.s.replace(/\s/g, ''), num = s => { const m = /(\d{1,3})$/.exec(s.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1')); return m ? +m[1] : null; };
  function farm(T, W, H) {
    const top = T.find(t => t.y < H * 0.09 && t.x > CX(W, H, 0.4) && t.x < CX(W, H, 0.64) && /^(분대선택|모집조합선택)$/.test(flat(t))), o = {};
    if (top) { if (/모집/.test(flat(top))) return { fresh: 'recruit' }; if (T.filter(t => /분대$/.test(flat(t)) && t !== top).length < 2) return null; const p = T.find(t => /^개.자분대$/.test(flat(t))); return { fresh: 'squad', ...(p ? { pick: [p.x / W, p.y / H] } : {}) }; }
    const inv = T.find(t => /(미래.위한|래.위한|위한)[투두]자$/.test(flat(t)) && flat(t).length < 14); if (!inv) return null;
    const digit = (t, f) => { const l = T.filter(q => q !== t && /^[\dOol|I]{1,3}$/.test(flat(q)) && f((q.x - t.x) / VW(W, H), (q.y - t.y) / H)); l.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)); return l.length ? num(flat(l[0])) : null; };
    const b = T.find(t => /^현.[잔진]액\d{0,3}$/.test(flat(t))), a = T.find(t => /^역.누적$|^역대누.$/.test(flat(t)));
    if (b) { const v = /\d$/.test(flat(b)) ? num(flat(b)) : digit(b, (x, y) => x > 0.01 && x < 0.12 && Math.abs(y) < 0.025 || Math.abs(x) < 0.06 && y > 0.02 && y < 0.1); if (v !== null) o.bal = v; }
    if (a) { const v = digit(a, (x, y) => Math.abs(x) < 0.05 && y > 0.02 && y < 0.12); if (v !== null) o.tot = v; o.at = 'list'; return o; }
    if (b || has(T, /[투두]자입구|[투두]자제한/)) { o.at = 'shop'; if (has(T, /^[투두]자제한$|기능사용.가/)) o.lim = true; return o; }
    if (!has(T, /정기작전|실천자목록|계속탐험|탐험시작/)) return null; o.at = 'home'; const v = digit(inv, (x, y) => Math.abs(x) < 0.08 && y > 0.015 && y < 0.07); if (v !== null) o.bal = v; return o;
  }
  const isId = id => Object.hasOwn(MOVE, id), idOf = n => { const q = near(n, parts, 0.15); return q ? byName[q] : null; };
  const read = (T, hits, W, H, hot) => { const o = {}, fm = farm(T, W, H); if (fm) o.farm = fm; const e = event(T, W, H), g = gain(T, W, H), s = shop(T, W, H), b = box(T, hits, W, H); if (e) o.event = e; if (g) o.gain = g; if (s) o.shop = s; if (b) o.box = b; if (!g && !s && !b) { const p = spare(T, hits, W, H, e, hot); if (p) o.spare = p; } if (broke(T, W, H)) o.broke = true; return o; };
  return { isId, idOf, init, read };
})();
if (typeof module !== 'undefined') module.exports = SENSE;

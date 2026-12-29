// 창 목록과 위치만 읽는다. 게임 프로세스의 메모리나 입력은 건드리지 않는다.
const koffi = require('koffi');
const u = koffi.load(process.env.BF_SHIM || 'user32.dll'), k = koffi.load(process.env.BF_SHIM || 'kernel32.dll'), d = koffi.load(process.env.BF_SHIM || 'dwmapi.dll');
const RECT = koffi.struct('RECT', { left: 'int32', top: 'int32', right: 'int32', bottom: 'int32' });
const POINT = koffi.struct('POINT', { x: 'int32', y: 'int32' });
const f = {
  find: u.func('intptr_t __stdcall FindWindowExW(intptr_t, intptr_t, void*, void*)'),
  visible: u.func('int __stdcall IsWindowVisible(intptr_t)'), iconic: u.func('int __stdcall IsIconic(intptr_t)'), zoomed: u.func('int __stdcall IsZoomed(intptr_t)'), alive: u.func('int __stdcall IsWindow(intptr_t)'),
  text: u.func('int __stdcall GetWindowTextW(intptr_t, _Out_ uint16_t*, int)'), cls: u.func('int __stdcall GetClassNameW(intptr_t, _Out_ uint16_t*, int)'),
  pid: u.func('uint32_t __stdcall GetWindowThreadProcessId(intptr_t, _Out_ uint32_t*)'), fg: u.func('intptr_t __stdcall GetForegroundWindow()'),
  client: u.func('int __stdcall GetClientRect(intptr_t, _Out_ RECT*)'), rect: u.func('int __stdcall GetWindowRect(intptr_t, _Out_ RECT*)'), toScreen: u.func('int __stdcall ClientToScreen(intptr_t, _Inout_ POINT*)'),
  key: u.func('int16_t __stdcall GetAsyncKeyState(int)'),
  show: u.func('int __stdcall ShowWindow(intptr_t, int)'), near: u.func('intptr_t __stdcall GetWindow(intptr_t, uint32_t)'), front: u.func('int __stdcall SetForegroundWindow(intptr_t)'),
  attr: d.func('int32_t __stdcall DwmGetWindowAttribute(intptr_t, uint32_t, _Out_ RECT*, uint32_t)'),
  open: k.func('intptr_t __stdcall OpenProcess(uint32_t, int, uint32_t)'), close: k.func('int __stdcall CloseHandle(intptr_t)'), image: k.func('int __stdcall QueryFullProcessImageNameW(intptr_t, uint32_t, _Out_ uint16_t*, _Inout_ uint32_t*)')
};
const str = (fn, h) => { const b = new Uint16Array(512), n = fn(h, b, 512); return String.fromCharCode(...b.subarray(0, Math.max(0, n))); };
const title = h => str(f.text, h), cls = h => str(f.cls, h);
const pidOf = h => { const o = [0]; f.pid(h, o); return o[0]; };
function exe(pid) { const p = f.open(0x1000, 0, pid); if (!p) return ''; try { const b = new Uint16Array(1024), n = [1024]; return f.image(p, 0, b, n) ? String.fromCharCode(...b.subarray(0, n[0])).split('\\').pop() : ''; } finally { f.close(p); } }
const box = r => ({ x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top });
function list(self) {
  const out = []; let h = 0;
  for (let i = 0; i < 3000 && (h = f.find(0, h, null, null)); i++) { if (!f.visible(h)) continue; const t = title(h); if (!t) continue; const pid = pidOf(h); if (pid === self) continue; out.push({ h, t, c: cls(h), pid }); }
  return out;
}
const NAME = /^(명일방주|arknights|明日方舟|アークナイツ)/i;
// 이름이 비슷한 브라우저 탭이나 런처보다 게임 창(Unity)을 우선한다
function findGame(self, picked) {
  let best = null;
  for (const w of list(self)) {
    let s = 0; if (picked && w.t === picked.t && w.c === picked.c) s = 100;
    else { const named = NAME.test(w.t), unity = w.c === 'UnityWndClass'; if (!unity) continue; if (named) s = 20; else if (/arknights|명일방주/i.test(exe(w.pid))) s = 10; else continue; }
    const r = info(w.h); if (!r) continue; if (!best || s > best.s || s === best.s && r.client.width > best.a) best = { ...w, s, a: r.client.width };
  }
  return best;
}
function info(h) {
  if (!f.alive(h)) return null;
  const c = {}, w = {}, e = {}, p = { x: 0, y: 0 }; f.client(h, c); f.rect(h, w); f.toScreen(h, p);
  const outer = f.attr(h, 9, e, 16) === 0 && e.right > e.left ? box(e) : box(w);
  return { min: !!f.iconic(h), max: !!f.zoomed(h), outer, client: { x: p.x, y: p.y, width: c.right, height: c.bottom } };
}
// 우리 보조창을 포커스를 빼앗지 않고 다시 편다
const unminimize = buf => f.show(buf.readBigInt64LE(0), 4);
// 창 a가 우리 창보다 앞에 있는지 본다 (창 순서만 읽는다)
const above = (a, buf) => { let h = buf.readBigInt64LE(0); for (let i = 0; i < 500 && (h = f.near(h, 3)); i++) if (Number(h) === Number(a)) return true; return false; };
// 길잡이를 닫았을 때 원래 보던 게임 창으로 돌아간다
const focus = h => f.front(h);
module.exports = { above, focus, unminimize, list, findGame, info, foreground: () => f.fg(), pressed: () => f.key(1) < 0, pidOf };

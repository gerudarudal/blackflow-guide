// 구조적 원리. 게임 창의 위치와 화면만 읽는다. 게임 메모리를 읽거나 게임에 입력을 보내지 않는다.
const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, screen, shell, protocol, desktopCapturer, session } = require('electron');
const path = require('path'), fs = require('fs'), dock = require('./dock');
const win32 = process.platform === 'win32';
let api = null, apiError = '';
try { api = require('./winapi'); } catch (e) { apiError = String(e && e.message || e); }

const KEYS = { moved: 'F7', toggle: 'F8', tier: 'F9', compact: 'F10' };
const DEFAULTS = { keys: KEYS, opacity: 1, size: 1, compact: false, dock: true, tier: true, pick: null, open: false, tabY: 0.5, full: { width: 560, height: 760 }, mini: { width: 400, height: 460 } };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const at = f => path.join(__dirname, f), file = () => path.join(app.getPath('userData'), 'settings.json');
let updater;
let win, scan, tab, tray, cfg, failed = [], saveTimer, floor = 1;

/* ---------- 설정 ---------- */
function load() {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(file(), 'utf8').replace(/^\uFEFF/, '')) || {}; } catch {}
  const keys = { ...KEYS, ...(s.keys || {}) }; delete keys.pass;
  cfg = { ...DEFAULTS, ...s, keys, full: { ...DEFAULTS.full, ...(s.full || {}) }, mini: { ...DEFAULTS.mini, ...(s.mini || {}) } };
  cfg.opacity = clamp(Number(cfg.opacity) || 1, 0.35, 1); delete cfg.glass; cfg.size = clamp(Number(cfg.size) || 1, 0.7, 1.5);
  for (const k of ['full', 'mini']) for (const d of ['width', 'height']) if (!(cfg[k][d] > 0)) cfg[k][d] = DEFAULTS[k][d];
}
function save() { clearTimeout(saveTimer); try { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(file(), JSON.stringify(cfg, null, 2)); } catch (e) { log('save', e); } }
const later = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };
function log(...a) { const t = new Date().toISOString() + ' ' + a.map(x => x instanceof Error ? x.stack : typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n'; try { const f = path.join(app.getPath('userData'), 'log.txt'); if (fs.existsSync(f) && fs.statSync(f).size > 300000) fs.unlinkSync(f); fs.appendFileSync(f, t); } catch {} }

/* ---------- 보조창 크기와 위치 ---------- */
// 저장하는 크기는 1920x1080 기준이고 화면에 낼 때 모니터 비율을 곱한다. 위치는 남는 공간의 비율(fx, fy)로 저장한다.
const area = d => d.workArea, slot = () => (cfg.compact ? 'mini' : 'full'), alive = w => w && !w.isDestroyed();
const ratio = a => clamp(Math.min(a.width / 1920, a.height / 1040), 0.6, 3) * cfg.size;
const display = s => screen.getAllDisplays().find(d => d.id === s.display) || screen.getPrimaryDisplay();
function floating(s, d = display(s)) {
  const a = area(d), z = ratio(a), width = Math.round(Math.min(s.width * z, a.width)), height = Math.round(Math.min(s.height * z, a.height));
  return { x: Math.round(a.x + clamp(s.fx ?? 1, 0, 1) * (a.width - width)), y: Math.round(a.y + clamp(s.fy ?? 0.05, 0, 1) * (a.height - height)), width, height };
}
let zoom = 0, docked = '';
function apply(b, z) {
  const o = win.getBounds(); win.setMinimumSize(Math.round(Math.min(280 * z, b.width)), Math.round(Math.min(220 * z, b.height)));
  if (o.x !== b.x || o.y !== b.y || o.width !== b.width || o.height !== b.height) win.setBounds(b);
  if (Math.abs(zoom - z) > 0.001) { zoom = z; win.webContents.setZoomFactor(z); }
}
/* 전체화면: 게임이 화면을 꽉 채워 옆에 자리가 없으면, 오른쪽 가장자리 손잡이로 길잡이를 게임 위에 열고 닫는다 */
let wide = false, grab = null;
const raise = () => { if (!wide || !game.active) return; if (cfg.open && win.isVisible()) win.moveTop(); if (alive(tab) && tab.isVisible()) tab.moveTop(); };
function filled() { if (!cfg.dock || !game.dip) return false; if (game.min) return wide; const a = area(screen.getDisplayMatching(game.dip)); return !dock(game.dip, a, ratio(a), { ...cfg[slot()], fit: !cfg.compact }); }
function drawer() {
  if (game.min) { if (alive(tab) && tab.isVisible()) tab.hide(); if (win.isVisible() && !win.isMinimized()) win.hide(); return; }
  const c = game.client, a = area(screen.getDisplayMatching(game.dip)), z = ratio(a), s = cfg[slot()], width = Math.round(Math.min(s.width * z, c.width * 0.5)), top = cfg.compact ? Math.round(c.height * 0.12) : 0, height = Math.round(cfg.compact ? Math.min(s.height * z, c.height - top) : c.height);
  if (cfg.open) {
    if (win.isMinimized()) { try { if (win32) api.unminimize(win.getNativeWindowHandle()); } catch (e) { log('drawer', e); } if (win.isMinimized()) win.restore(); }
    apply({ x: Math.round(c.x + c.width - width), y: Math.round(c.y + top), width, height }, z); if (!win.isVisible()) { win.showInactive(); topState = null; }
  } else if (win.isVisible() && !win.isMinimized()) win.hide();
  if (alive(tab)) {
    if (game.active) {
      const w = Math.round(32 * z), h = Math.round(104 * z), b = { x: Math.round(c.x + c.width - w - (cfg.open ? width : 0)), y: Math.round(c.y + clamp(cfg.tabY, 0, 1) * (c.height - h)), width: w, height: h }, o = tab.getBounds();
      if (o.x !== b.x || o.y !== b.y || o.width !== b.width || o.height !== b.height) tab.setBounds(b); tab.webContents.setZoomFactor(z); tab.webContents.send('state', { open: cfg.open, key: cfg.keys.toggle });
      if (!tab.isVisible()) { tab.showInactive(); tab.setAlwaysOnTop(true, 'screen-saver'); }
    } else if (tab.isVisible()) tab.hide();
  }
  if (docked !== 'full') { docked = 'full'; push(); }
}
function setOpen(v) {
  let mine = false; if (!v) try { mine = api.pidOf(api.foreground()) === process.pid; } catch {}
  cfg.open = v; self = false; topState = null; layout(); later(); if (mine && wide && api.focus && game.h) try { api.focus(game.h); } catch (e) { log('focus', e); } setTimeout(heal, 150);
}
// 창이 기억하는 상태와 실제로 보이는 상태가 어긋나면 스스로 바로잡는다 (게임이 위로 올라와 가린 경우도)
const healed = {};
function heal() {
  if (!alive(win) || !game.h || game.min || !game.active) return; const bad = [], top = [];
  if (wide) { if (cfg.open !== (win.isVisible() && !win.isMinimized())) bad.push('win'); if (alive(tab) && !tab.isVisible()) bad.push('tab'); }
  if (alive(scan) && cfg.tier && !scan.isVisible()) bad.push('scan');
  if (api.above) for (const [n, w] of [['scan', scan], ['win', wide && win], ['tab', wide && tab]]) if (w && alive(w) && w.isVisible() && !w.isMinimized()) try { if (api.above(game.h, w.getNativeWindowHandle())) { bad.push(n + ' under'); top.push(w); } } catch {}
  if (!bad.length) return; const k = bad.join(); if (!(Date.now() - healed[k] < 30000)) { healed[k] = Date.now(); log('heal', k); }
  topState = null; for (const w of top) { w.setAlwaysOnTop(false); w.setAlwaysOnTop(true, 'screen-saver'); w.moveTop(); } layout(); feed(); raise();
}
function layout() {
  if (!alive(win)) return; const f = filled();
  if (f !== wide) { wide = f; topState = null; log('full', f); if (!f) { if (alive(tab)) tab.hide(); if (!win.isVisible()) win.showInactive(); } }
  if (wide) { drawer(); onTop(); feed(); return raise(); }
  if (win.isMinimized()) return;
  const s = cfg[slot()]; let side = '';
  if (cfg.dock && game.dip && !game.min) {
    const a = area(screen.getDisplayMatching(game.dip)), z = ratio(a), b = dock(game.dip, a, z, { ...s, fit: !cfg.compact });
    if (b) { side = b.side; apply({ x: b.x, y: b.y, width: b.width, height: b.height }, z); }
  }
  if (!side && (docked || !game.dip || !cfg.dock || zoom === 0)) { const d = display(s); apply(floating(s, d), ratio(area(d))); }
  if (side !== docked) { docked = side; push(); }
}
function remember(resized) {
  const b = win.getBounds(), d = screen.getDisplayMatching(b), a = area(d), s = cfg[slot()], z = ratio(a);
  if (resized) { s.width = b.width / z; if (!docked || cfg.compact) s.height = b.height / z; }
  if (!docked) { s.display = d.id; s.fx = clamp((b.x - a.x) / Math.max(1, a.width - b.width), 0, 1); s.fy = clamp((b.y - a.y) / Math.max(1, a.height - b.height), 0, 1); }
  later();
}
const state = () => ({ compact: cfg.compact, opacity: cfg.opacity, size: cfg.size, keys: cfg.keys, failed, dock: cfg.dock, docked, tier: cfg.tier, game: game.h ? 'found' : api ? 'none' : 'error', scan: scanStatus });
const push = () => { if (alive(win)) win.webContents.send('state', state()); };
function setCompact(v) { cfg.compact = v; if (win.isMinimized()) return wake(); const d = docked; layout(); if (!d && !docked) { const s = cfg[slot()]; apply(floating(s), ratio(area(display(s)))); } push(); later(); menus(); }
function setDock(v) { cfg.dock = v; if (!v && docked) { docked = ''; remember(false); } layout(); push(); later(); menus(); }
function setTier(v) { cfg.tier = v; feed(); push(); later(); menus(); }
function show() { if (!alive(win)) return; if (wide) return setOpen(true); self = false; if (win.isMinimized()) win.restore(); win.show(); layout(); }
function wake() { // 게임의 포커스를 빼앗지 않고 보조창을 편다
  if (win.isMinimized()) { try { if (win32) api.unminimize(win.getNativeWindowHandle()); } catch (e) { log('wake', e); } if (win.isMinimized()) win.restore(); }
  if (!win.isVisible()) win.showInactive(); topState = null; layout(); onTop();
}
function toggle() { if (wide) return setOpen(!cfg.open); if (win.isMinimized() || !win.isVisible()) wake(); else win.minimize(); self = false; }
function reset() { cfg.size = 1; cfg.full = { ...DEFAULTS.full }; cfg.mini = { ...DEFAULTS.mini }; cfg.dock = true; cfg.pick = null; game.h = 0; docked = 'x'; show(); push(); later(); menus(); }

/* ---------- 게임 창 따라다니기 ---------- */
const game = { h: 0, dip: null, client: null, info: null, min: false, active: false };
let offAt = 0; // 창을 바꾸는 순간 잠깐 비는 포커스에는 반응하지 않는다
let self = false, topState = null, lastFind = 0, lastBox = '';
const toDip = r => (win32 ? screen.screenToDipRect(null, r) : r);
function lose() { if (game.h) log('game lost'); Object.assign(game, { h: 0, dip: null, client: null, info: null, min: false, active: false }); lastBox = ''; feed(); layout(); push(); onTop(); }
function onTop() {
  const want = game.h ? game.active : !cfg.dock; if (want === topState || !alive(win)) return; topState = want;
  win.setAlwaysOnTop(want, wide ? 'screen-saver' : 'floating');
  if (!want && game.h) try { win.moveAbove(`window:${game.h}:0`); } catch {}
}
function track() {
  if (!api || !alive(win)) return;
  try {
    if (!game.h) {
      if (Date.now() - lastFind < 1000) return; lastFind = Date.now();
      const g = api.findGame(process.pid, cfg.pick); if (!g) { onTop(); return; }
      game.h = g.h; log('game', { t: g.t, c: g.c, info: api.info(g.h) }); push();
    }
    const i = api.info(game.h); if (!i) return lose();
    const fg = api.foreground(), now = fg === game.h || !!fg && api.pidOf(fg) === process.pid; if (now) offAt = 0; else if (!offAt) offAt = Date.now();
    const active = now || game.active && Date.now() - offAt < (fg ? 250 : 1500), key = JSON.stringify([i, active]);
    if (key === lastBox) return; lastBox = key;
    const was = game.min; game.info = i; game.min = i.min || i.client.width < 200; game.active = active;
    if (!game.min) { game.dip = toDip(i.outer); game.client = toDip(i.client); }
    if (cfg.dock && !wide && game.min && !was && win.isVisible() && !win.isMinimized()) { self = true; win.minimize(); }
    if (!game.min && self) { self = false; wake(); }
    layout(); onTop(); feed();
  } catch (e) { log('track', e); game.h = 0; lastFind = Date.now() + 4000; }
}

/* ---------- 티어 표시창 ---------- */
const kept = {};
let scanStatus = 'loading', source = null, sourceFor = 0, seeking = false, mode = 'window', retryAt = 0;
async function seek() {
  if (seeking || Date.now() < retryAt || !game.h) return; seeking = true; const h = game.h;
  try {
    const d = screen.getDisplayMatching(game.client), list = await desktopCapturer.getSources({ types: [mode], thumbnailSize: { width: 0, height: 0 } });
    const s = mode === 'window' ? list.find(x => x.id.split(':')[1] === String(h)) : list.find(x => x.display_id === String(d.id)) || list[0];
    if (!s) { retryAt = Date.now() + 2000; log('no source', mode, h); } else if (h === game.h) { source = s.id; sourceFor = h; log('source', s.id); }
  } catch (e) { retryAt = Date.now() + 3000; log('seek', e); } finally { seeking = false; if (source || retryAt) setTimeout(feed, source ? 0 : 2100); }
}
function feed() {
  if (!alive(scan)) return;
  if (sourceFor !== game.h) { source = null; sourceFor = 0; }
  const ok = cfg.tier && game.h && !game.min && game.active;
  if (ok) { const o = scan.getBounds(), b = game.client; if (o.x !== b.x || o.y !== b.y || o.width !== b.width || o.height !== b.height) scan.setBounds(b); if (!scan.isVisible()) { scan.showInactive(); scan.setAlwaysOnTop(true, 'screen-saver'); raise(); } if (!source) seek(); }
  else if (scan.isVisible()) { scan.setIgnoreMouseEvents(true); solid = false; over = -1; scan.hide(); }
  let geo = null;
  if (game.info) { geo = { outer: game.info.outer, client: game.info.client }; if (mode === 'screen') { const d = screen.getDisplayMatching(game.client); geo.screen = win32 ? screen.dipToScreenRect(null, d.bounds) : d.bounds; } }
  scan.webContents.send('state', { on: !!(cfg.tier && game.h && !game.min && source), pause: !ok, source, geo, floor, cover: wide && cfg.open && win.isVisible() && game.client ? { x: (win.getBounds().x - game.client.x) / game.client.width, y: (win.getBounds().y - game.client.y) / game.client.height, b: (win.getBounds().y + win.getBounds().height - game.client.y) / game.client.height } : null });
}

// 물음표나 설명 위에 마우스가 있을 때만 클릭을 받는다. 게임이 마우스 신호를 독차지해도 되도록 커서 위치를 직접 본다
let areas = [], over = -1, solid = false, held = false; const shots = {};
const covered = () => { if (!wide) return false; const p = screen.getCursorScreenPoint(); return [cfg.open && win, tab].some(w => { if (!alive(w) || !w.isVisible()) return false; const b = w.getBounds(); return p.x >= b.x && p.y >= b.y && p.x < b.x + b.width && p.y < b.y + b.height; }); };
function pointer() {
  if (!alive(scan)) return; let i = -1; const cov = covered(); // 길잡이가 덮은 곳은 게임이 아니다
  if (!cov && areas.length && scan.isVisible() && game.active) { const p = screen.getCursorScreenPoint(), b = scan.getBounds(), x = p.x - b.x, y = p.y - b.y; for (let k = areas.length - 1; k >= 0 && i < 0; k--) { const [l, t, w, h] = areas[k]; if (x >= l && x < l + w && y >= t && y < t + h) i = k; } }
  // 게임 안을 누르면 맵이 움직일 수 있어서, 화면이 바뀌기 전에 표시를 먼저 감추게 한다
  if (held && !(scan.isVisible() && game.active)) { held = false; scan.webContents.send('press', false); } // 누른 채 다른 창으로 가도 뗀 것으로 본다
  if (api && api.pressed && scan.isVisible()) { let d = false; try { d = api.pressed(); } catch {} if (d !== held) { const p = screen.getCursorScreenPoint(), b = scan.getBounds(), inside = p.x >= b.x && p.y >= b.y && p.x < b.x + b.width && p.y < b.y + b.height; if (!d) { held = false; scan.webContents.send('press', false); } else if (i < 0 && inside && !cov && game.active) { held = true; scan.webContents.send('press', true); } } }
  if (i === over) return; over = i; const s = i >= 0; if (s !== solid) { solid = s; scan.setIgnoreMouseEvents(!s); if (s) { scan.moveTop(); raise(); } } scan.webContents.send('over', i);
}

/* ---------- 창 만들기 ---------- */
const lock = w => { w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e, url) => { e.preventDefault(); if (w === win && /^https:\/\//.test(url)) shell.openExternal(url); }); w.webContents.on('console-message', e => { if (e.level === 'error') log('page', e.message); }); };
function create() {
  win = new BrowserWindow({ ...floating(cfg[slot()]), frame: false, backgroundColor: '#1a1b1d', show: false, maximizable: false, fullscreenable: false, title: '구조적 원리', icon: at('icon.png'),
    webPreferences: { preload: at('preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  win.setOpacity(cfg.opacity); lock(win);
  win.on('will-move', e => { if (wide && screen.getAllDisplays().length < 2) return e.preventDefault(); if (docked) { docked = ''; cfg.dock = false; push(); menus(); } }); // 손으로 끌면 게임에서 떼어 낸다
  win.on('moved', () => { remember(false); }); win.on('resized', () => { remember(true); if (wide) layout(); });
  win.on('restore', () => { self = false; layout(); });
  win.on('closed', () => app.quit());
  win.webContents.on('did-finish-load', () => { zoom = 0; layout(); push(); });
  win.once('ready-to-show', () => { win.showInactive(); layout(); });
  win.loadFile(at('overlay.html'));

  scan = new BrowserWindow({ width: 400, height: 300, show: false, frame: false, transparent: true, hasShadow: false, focusable: false, skipTaskbar: true, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true, title: '흑류수해 티어 표시',
    webPreferences: { preload: at('scan-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  scan.setIgnoreMouseEvents(true); scan.setAlwaysOnTop(true, 'screen-saver'); lock(scan); // 평소에는 클릭이 게임으로 통과한다
  scan.webContents.on('did-finish-load', () => { feed(); for (const k in kept) scan.webContents.send(k, kept[k]); });
  scan.webContents.on('render-process-gone', (_e, d) => { log('scan gone', d); setTimeout(() => alive(scan) && scan.reload(), 1500); });
  scan.loadURL('bf://app/scan.html');

  tab = new BrowserWindow({ width: 32, height: 104, show: false, frame: false, transparent: true, hasShadow: false, focusable: false, skipTaskbar: true, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true, title: '흑류수해 손잡이',
    webPreferences: { preload: at('tab-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  lock(tab); tab.webContents.on('did-finish-load', () => layout()); tab.loadFile(at('tab.html'));
}
function hotkeys() {
  const run = { toggle, tier: () => setTier(!cfg.tier), compact: () => setCompact(!cfg.compact), moved: () => win.webContents.send('moved') }; failed = [];
  for (const k of Object.keys(run)) { let ok = false; try { ok = globalShortcut.register(String(cfg.keys[k]), run[k]); } catch {} if (!ok) failed.push(k); }
}
function menus() {
  if (tray) tray.setContextMenu(Menu.buildFromTemplate([
    { label: '보조창 열기', click: show },
    { label: `화면 인식 (${cfg.keys.tier})`, type: 'checkbox', checked: cfg.tier, click: () => setTier(!cfg.tier) },
    { label: '게임 창 옆에 붙이기', type: 'checkbox', checked: cfg.dock, click: () => setDock(!cfg.dock) },
    { label: `간단히 보기 (${cfg.keys.compact})`, type: 'checkbox', checked: cfg.compact, click: () => setCompact(!cfg.compact) },
    { type: 'separator' }, { label: '창 위치와 크기 되돌리기', click: reset },
    { label: '업데이트 확인', click: () => { show(); updater.action('check'); } },
    { label: '설정 폴더 열기 (단축키, 기록)', click: () => { save(); shell.openPath(app.getPath('userData')); } },
    { type: 'separator' }, { label: '끝내기', click: () => app.quit() } ]));
  // 작업 표시줄 아이콘을 오른쪽 클릭했을 때 나오는 메뉴
  if (win32) try { app.setUserTasks([['--bf-tier', cfg.tier ? '화면 인식 끄기' : '화면 인식 켜기'], ['--bf-dock', cfg.dock ? '게임 창에서 떼기' : '게임 창 옆에 붙이기'], ['--bf-reset', '창 위치와 크기 되돌리기'], ['--bf-quit', '끝내기']].map(([a, t]) => ({ program: process.execPath, arguments: (app.isPackaged ? '' : `"${app.getAppPath()}" `) + a, iconPath: process.execPath, iconIndex: 0, title: t, description: t }))); } catch (e) { log('tasks', e); }
}
const command = argv => { const has = a => argv.includes('--bf-' + a); if (has('quit')) app.quit(); else if (has('tier')) setTier(!cfg.tier); else if (has('dock')) setDock(!cfg.dock); else if (has('reset')) reset(); else show(); };

const SERVE = { 'scan.html': 'text/html; charset=utf-8', 'scan.js': 'text/javascript; charset=utf-8', 'ocr.js': 'text/javascript; charset=utf-8', 'track.js': 'text/javascript; charset=utf-8', 'mapread.js': 'text/javascript; charset=utf-8', 'barread.js': 'text/javascript; charset=utf-8', 'icons.bin': 'application/octet-stream', 'bands.bin': 'application/octet-stream', 'sense.js': 'text/javascript; charset=utf-8', 'events.json': 'application/json', 'nodeinfo.json': 'application/json', 'items.json': 'application/json', 'maps.json': 'application/json', 'marks.json': 'application/json', 'ort/ort.wasm.min.js': 'text/javascript', 'ort/ort-wasm-simd-threaded.mjs': 'text/javascript', 'ort/ort-wasm-simd-threaded.wasm': 'application/wasm', 'models/det.onnx': 'application/octet-stream', 'models/korean_rec.onnx': 'application/octet-stream', 'models/chars.json': 'application/json', 'fonts/barlow-600.woff2': 'font/woff2' };
protocol.registerSchemesAsPrivileged([{ scheme: 'bf', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('enable-features', 'AllowWgcWindowCapturer');
app.setAppUserModelId('kr.fan.blackflowguide');

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, argv) => { if (alive(win)) command(argv); });
  app.whenReady().then(() => {
    if (process.argv.includes('--bf-quit')) return app.quit();
    Menu.setApplicationMenu(null); load(); log('start', app.getVersion(), process.platform, apiError);
    protocol.handle('bf', async r => { const p = decodeURIComponent(new URL(r.url).pathname).slice(1), t = Object.hasOwn(SERVE, p) && SERVE[p]; return t ? new Response(await fs.promises.readFile(at(p)), { headers: { 'content-type': t, 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' } }) : new Response('', { status: 404 }); });
    // 화면 읽기 권한은 티어 표시창에만 준다
    const mine = (w, p, o) => { const ok = (p === 'media' || p === 'display-capture') && (alive(scan) && w === scan.webContents || !w && /^bf:\/\/app\/?$/.test(o || '')); if (!ok) log('denied', p, o); return ok; };
    session.defaultSession.setPermissionRequestHandler((w, p, cb, d) => cb(mine(w, p, d && (d.securityOrigin || d.requestingUrl)))); session.defaultSession.setPermissionCheckHandler((w, p, o) => mine(w, p, o));
    updater = require('./update').start({app,cfg,save,game,log,send: data => { if(alive(win)) win.webContents.send('update', data); }});
    create(); hotkeys();
    try { tray = new Tray(at('icon.png')); tray.setToolTip('구조적 원리'); tray.on('click', show); } catch (e) { log('tray', e); }
    menus(); if (!fs.existsSync(file())) save();
    setInterval(track, 40); setInterval(pointer, 30); setInterval(heal, 500);
    let t; const again = () => { clearTimeout(t); t = setTimeout(() => { lastBox = ''; layout(); }, 300); };
    for (const e of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(e, again);
  });
  ipcMain.on('do', (e, what, v) => {
    if (!alive(win) || e.sender !== win.webContents) return;
    if (what === 'update') { updater?.action(v); return; }
    if (what === 'hide') { self = false; if (wide) setOpen(false); else win.minimize(); } else if (what === 'quit') app.quit();
    else if (what === 'compact') setCompact(!cfg.compact); else if (what === 'dock') setDock(!cfg.dock); else if (what === 'tier') setTier(!cfg.tier);
    else if (what === 'floor') { floor = clamp(Number(v) || 1, 1, 6); feed(); }
    else if (what === 'feedback') shell.openExternal('https://docs.google.com/forms/d/e/1FAIpQLSd0FH184CvxFIwvReaCwMxXKrYs4BdJ491AlgxW5Y23lxBADQ/viewform');
    else if (what === 'route' || what === 'hint' || what === 'ask' || what === 'drop' || what === 'flow' || what === 'farm') { if (what !== 'drop') kept[what] = v; if (alive(scan)) scan.webContents.send(what, v); }
    else if (what === 'size') { cfg.size = clamp(Number(v) || 1, 0.7, 1.5); const f = !docked; layout(); if (f && !docked && !win.isMinimized()) { const s = cfg[slot()]; apply(floating(s), ratio(area(display(s)))); } push(); later(); }
    else if (what === 'opacity') { cfg.opacity = clamp(Number(v) || 1, 0.35, 1); win.setOpacity(cfg.opacity); later(); }
    else if (what === 'windows') { let l = []; try { l = api ? api.list(process.pid).map(w => ({ t: w.t, c: w.c })) : []; } catch (x) { log('list', x); } win.webContents.send('windows', l); }
    else if (what === 'pick') { cfg.pick = v && v.t ? { t: String(v.t), c: String(v.c) } : null; game.h = 0; lastFind = 0; lastBox = ''; later(); }
  });
  ipcMain.on('tab', (e, k) => {
    if (!alive(tab) || e.sender !== tab.webContents || !game.client) return; const p = screen.getCursorScreenPoint(), b = tab.getBounds(), c = game.client;
    if (k === 'toggle') { grab = null; setOpen(!cfg.open); } else if (k === 'grab') grab = p.y - b.y; else if (k === 'drop') { grab = null; later(); }
    else if (k === 'drag' && grab !== null) { cfg.tabY = clamp((p.y - grab - c.y) / Math.max(1, c.height - b.height), 0, 1); layout(); }
  });
  ipcMain.on('scan', (e, k, x) => {
    if (!alive(scan) || e.sender !== scan.webContents) return;
    if (k === 'found') { if (alive(win)) win.webContents.send('found', Array.isArray(x) ? x.slice(0, 20) : []); }
    else if (k === 'areas') { areas = Array.isArray(x) ? x.slice(0, 80) : []; }
    else if (k === 'note') log('scan', String(x).slice(0, 200));
    else if (k === 'shot') { if (x && x.b && x.b.length < 5e6 && /^(ap|bar)$/.test(x.k)) try { shots[x.k] = ((shots[x.k] || 0) + 1) % 3; const f = `unread-${x.k}-${shots[x.k]}.jpg`; fs.writeFileSync(path.join(app.getPath('userData'), f), Buffer.from(x.b)); log('saved', f); } catch (q) { log('shot', q); } }
    else if (k === 'phase') { if (alive(win)) win.webContents.send('phase', x); }
    else if (k === 'sense') { if (alive(win)) win.webContents.send('sense', x || null); }
    else if (k === 'bar') { if (alive(win) && x && Array.isArray(x.list)) win.webContents.send('bar', x); }
    else if (k === 'map') { if (alive(win)) win.webContents.send('map', x || null); }
    else if (k === 'status') { scanStatus = String(x); if(scanStatus==='ready') updater?.ready('ready'); log('scan', scanStatus); push(); }
    else if (k === 'lost') { source = null; retryAt = Date.now() + 1500; setTimeout(feed, 1600); }
    else if (k === 'black' && mode === 'window') { mode = 'screen'; log('black frames, using screen'); scan.setContentProtection(true); win.setContentProtection(true); tab.setContentProtection(true); source = null; feed(); }
  });
  app.on('will-quit', () => { globalShortcut.unregisterAll(); if (cfg) save(); });
  app.on('window-all-closed', () => app.quit());
}
